/* Yafgahoun homepage: hero lattice and ask box, scroll story, audio deck, library tabs, lite YouTube player, lesson rail. */
(function () {
	'use strict';

	var reduce = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var main   = document.querySelector( '.yh' );

	// Hero lattice: the brand's diamond grid, lit in gold around the pointer. Paused when off-screen.
	var cv = document.querySelector( '.yh-hero__lattice' );
	if (cv && cv.getContext) {
		var ctx  = cv.getContext( '2d' ), hero = cv.parentNode, W = 0, H = 0, dpr = 1, px = -999, py = -999, tx = -999, ty = -999, live = true, raf = 0;
		var size = function () {
			dpr = Math.min( window.devicePixelRatio || 1, 2 );
			W   = hero.clientWidth; H = hero.clientHeight;
			cv.width = W * dpr; cv.height = H * dpr;
			ctx.setTransform( dpr, 0, 0, dpr, 0, 0 );
			draw();
		};
		var draw = function () {
			ctx.clearRect( 0, 0, W, H );
			var s = 46, t = performance.now() / 4000;
			for (var y = -s; y < H + s; y += s / 2) {
				var row = Math.round( y / (s / 2) );
				for (var x = (row % 2) * s / 2 - s; x < W + s; x += s) {
					var d           = Math.hypot( x - px, y - py );
					var glow        = Math.max( 0, 1 - d / 260 );
					var base        = 0.06 + 0.04 * Math.sin( t + x * 0.01 + y * 0.013 );
					var a           = base + glow * 0.55;
					ctx.strokeStyle = 'rgba(179,135,64,' + a.toFixed( 3 ) + ')';
					ctx.lineWidth   = 1;
					ctx.beginPath();
					ctx.moveTo( x, y - s / 2 ); ctx.lineTo( x + s / 2, y ); ctx.lineTo( x, y + s / 2 ); ctx.lineTo( x - s / 2, y ); ctx.closePath();
					ctx.stroke();
					if (glow > 0.2) {
						ctx.fillStyle = 'rgba(214,182,122,' + (glow * 0.8).toFixed( 3 ) + ')'; ctx.fillRect( x - 1.5, y - 1.5, 3, 3 ); }
				}
			}
		};
		var loop = function () {
			px += (tx - px) * 0.12; py += (ty - py) * 0.12;
			draw();
			raf = live ? requestAnimationFrame( loop ) : 0;
		};
		size();
		window.addEventListener( 'resize', size );
		if ( ! reduce) {
			hero.addEventListener(
				'pointermove',
				function (e) {
					var r = hero.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top;
					if (px < -900) {
						px = tx; py = ty; }
				}
			);
			hero.addEventListener(
				'pointerleave',
				function () {
					tx = ty = -999; }
			);
			new IntersectionObserver(
				function (en) {
					live = en[0].isIntersecting;
					if (live && ! raf) {
						raf = requestAnimationFrame( loop ); }
				}
			).observe( hero );
		}
	}

	// Count the hero numbers up once, when they first show.
	var nums = document.querySelectorAll( '.yh-stats [data-count]' );
	if (nums.length && ! reduce) {
		var fmt = new Intl.NumberFormat( 'ar' );
		new IntersectionObserver(
			function (en, ob) {
				if ( ! en.some(
					function (x) {
						return x.isIntersecting; }
				)) {
					return; }
				ob.disconnect();
				nums.forEach(
					function (n) {
						var end  = Number( n.dataset.count ), t0 = performance.now(), dur = 1400;
						var step = function (now) {
							var p         = Math.min( 1, (now - t0) / dur ), e = 1 - Math.pow( 1 - p, 4 );
							n.textContent = fmt.format( Math.round( end * e ) );
							if (p < 1) {
								requestAnimationFrame( step ); }
						};
						requestAnimationFrame( step );
					}
				);
			}
		).observe( nums[0] );
	}

	// Ask boxes: live results from the archive, keyboard navigable; rotating real questions as placeholder.
	var api = main && main.dataset.ask;
	document.querySelectorAll( '.yh-ask' ).forEach(
		function (form) {
			var input = form.querySelector( 'input' ), panel = form.querySelector( '.yh-ask__panel' ), timer = 0, ctrl = null, sel = -1;
			var close = function () {
				panel.hidden = true; input.setAttribute( 'aria-expanded', 'false' ); sel = -1; };
			var esc   = function (t) {
				var d = document.createElement( 'span' ); d.textContent = t; return d.innerHTML; };
			var run   = function () {
				var q = input.value.trim();
				if (q.length < 2 || ! api) {
					close(); return; }
				if (ctrl) {
					ctrl.abort(); }
				ctrl    = new AbortController();
				var url = api + (api.indexOf( '?' ) > -1 ? '&' : '?') + 'q=' + encodeURIComponent( q ) + (form.dataset.type ? '&type=' + form.dataset.type : '');
				fetch( url, { signal: ctrl.signal } ).then(
					function (r) {
						return r.json(); }
				).then(
					function (rows) {
						panel.innerHTML = rows.length ? rows.map(
							function (r, i) {
								return '<a role="option" id="' + panel.id + '-' + i + '" href="' + esc( r.url ) + '"><em>' + esc( r.type ) + '</em><b>' + esc( r.title ) + '</b><small>' + esc( r.text ) + '</small></a>';
							}
						).join( '' ) : '<p>لا نتائج بهذه الكلمات. جرّب كلمة أقصر أو مرادفاً.</p>';
						panel.hidden    = false; input.setAttribute( 'aria-expanded', 'true' ); sel = -1;
					}
				).catch( function () {} );
			};
			input.addEventListener(
				'input',
				function () {
					clearTimeout( timer ); timer = setTimeout(
						run,
						220
					); }
			);
			input.addEventListener(
				'keydown',
				function (e) {
					var opts = panel.querySelectorAll( 'a' );
					if (e.key === 'Escape') {
						close(); return; }
					if (panel.hidden || ! opts.length || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Enter')) {
						return; }
					if (e.key === 'Enter') {
						if (sel > -1) {
									e.preventDefault(); opts[sel].click(); } return; }
					e.preventDefault();
					sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
					opts.forEach(
						function (o, i) {
							o.setAttribute( 'aria-selected', i === sel ? 'true' : 'false' ); }
					);
					input.setAttribute( 'aria-activedescendant', opts[sel].id );
				}
			);
			document.addEventListener(
				'click',
				function (e) {
					if ( ! form.contains( e.target )) {
							close(); } }
			);

			var samples = [];
			try {
				samples = JSON.parse( input.dataset.samples || '[]' ); } catch (e) {
				}
				if (samples.length && ! reduce) {
					var k = 0;
					setInterval(
						function () {
							if (document.activeElement === input || input.value) {
								return; }
							form.classList.add( 'is-swap' );
							setTimeout(
								function () {
									input.placeholder = samples[k++ % samples.length]; form.classList.remove( 'is-swap' ); },
								260
							);
						},
						3600
					);
				}
		}
	);

	// Who we are: handled in yx-live.js (cards, tags and the orbit).

	// Audio deck: one <audio>, a track list, and "continue where you stopped" kept on this device.
	var deck = document.querySelector( '[data-deck]' );
	if (deck) {
		var au  = deck.querySelector( '[data-audio]' ), seek = deck.querySelector( '[data-seek]' ), tm = deck.querySelector( '[data-time]' );
		var tEl = deck.querySelector( '[data-title]' ), sEl = deck.querySelector( '[data-series]' ), tracks = document.querySelectorAll( '.yh-track-btn' );
		var KEY = 'yx-listen', saved = null, lastSave = 0;
		try {
			saved = JSON.parse( localStorage.getItem( KEY ) || 'null' ); } catch (e) {
			}
			var clock = function (s) {
				s = Math.floor( s || 0 ); var h = Math.floor( s / 3600 ), m = Math.floor( s % 3600 / 60 ), x = ('0' + s % 60).slice( -2 ); return (h ? h + ':' + ('0' + m).slice( -2 ) : m) + ':' + x; };
		var load      = function (src, title, series, at) {
			au.src = src; tEl.textContent = title; sEl.textContent = series;
			tracks.forEach(
				function (b) {
					if (b.dataset.src === src) {
						b.setAttribute( 'aria-current', 'true' ); } else {
						b.removeAttribute( 'aria-current' ); } }
			);
			if (at) {
				au.addEventListener(
					'loadedmetadata',
					function f() {
								au.currentTime = at; au.removeEventListener(
									'loadedmetadata',
									f
								); }
				); }
		};
		if (saved && saved.src && saved.t > 5) {
			var r         = deck.querySelector( '.yh-deck__resume' ), b = deck.querySelector( '[data-resume]' );
			b.textContent = saved.title + ' (' + clock( saved.t ) + ')';
			r.hidden      = false;
			b.addEventListener(
				'click',
				function () {
					load( saved.src, saved.title, saved.series, saved.t ); au.play(); r.hidden = true; }
			);
		}
		deck.querySelector( '[data-toggle]' ).addEventListener(
			'click',
			function () {
				if (au.paused) {
					au.play(); } else {
					au.pause(); } }
		);
		au.addEventListener(
			'play',
			function () {
				deck.classList.add( 'is-playing' ); }
		);
		au.addEventListener(
			'pause',
			function () {
				deck.classList.remove( 'is-playing' ); }
		);
		au.addEventListener(
			'timeupdate',
			function () {
				if (au.duration) {
					seek.value = au.currentTime / au.duration * 100; }
				tm.textContent = clock( au.currentTime );
				if (Date.now() - lastSave > 4000) {
					lastSave = Date.now();
					try {
						localStorage.setItem( KEY, JSON.stringify( { src: au.currentSrc, title: tEl.textContent, series: sEl.textContent, t: au.currentTime } ) ); } catch (e) {
						}
				}
			}
		);
		seek.addEventListener(
			'input',
			function () {
				if (au.duration) {
					au.currentTime = seek.value / 100 * au.duration; } }
		);
		tracks.forEach(
			function (b) {
				b.addEventListener(
					'click',
					function () {
						load( b.dataset.src, b.dataset.title, b.dataset.series, 0 ); au.play(); }
				);
			}
		);
	}

	// Library tabs: roving focus, sliding ink under the active tab.
	var tablist = document.querySelector( '.yh-tabs' );
	if (tablist) {
		var tabs  = Array.prototype.slice.call( tablist.querySelectorAll( '[role="tab"]' ) ), ink = tablist.querySelector( '.yh-tabs__ink' );
		var place = function (t) {
			var a                = t.getBoundingClientRect(), b = tablist.getBoundingClientRect();
			ink.style.inlineSize = a.width + 'px';
			ink.style.left       = '0'; ink.style.right = 'auto';
			ink.style.transform = 'translateX(' + (a.left - b.left) + 'px)';
		};
		var pick  = function (t, focus) {
			tabs.forEach(
				function (x) {
					var on = x === t;
					x.setAttribute( 'aria-selected', on ? 'true' : 'false' );
					x.tabIndex = on ? 0 : -1;
					document.getElementById( x.getAttribute( 'aria-controls' ) ).hidden = ! on;
				}
			);
			place( t );
			if (focus) {
				t.focus(); }
		};
		tabs.forEach(
			function (t, i) {
				t.addEventListener(
					'click',
					function () {
						pick( t ); }
				);
				t.addEventListener(
					'keydown',
					function (e) {
						var d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; // RTL: left moves forward
						if (d) {
							e.preventDefault(); pick( tabs[(i + d + tabs.length) % tabs.length], true ); }
					}
				);
			}
		);
		var first = tabs.filter(
			function (t) {
				return t.getAttribute( 'aria-selected' ) === 'true'; }
		)[0] || tabs[0];
		requestAnimationFrame(
			function () {
				ink.style.transition = 'none'; place( first ); requestAnimationFrame(
					function () {
									ink.style.transition = ''; }
				); }
		);
		// Widths change when the web font arrives or the window resizes.
		if (window.ResizeObserver) {
			new ResizeObserver(
				function () {
						place(
							tabs.filter(
								function (t) {
									return t.getAttribute( 'aria-selected' ) === 'true'; }
							)[0]
						); }
			).observe( tablist ); }
	}

	// Lite YouTube: the iframe loads only when the visitor presses play.
	var player = document.querySelector( '.yh-player' );
	if (player) {
		var title = player.querySelector( '.yh-player__title' );
		var embed = function (id) {
			var f             = document.createElement( 'iframe' );
			f.src             = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent( id ) + '?autoplay=1&rel=0';
			f.title           = title.textContent;
			f.allow           = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
			f.allowFullscreen = true;
			var cur           = player.querySelector( 'iframe, .yh-player__poster' );
			cur.replaceWith( f );
		};
		player.addEventListener(
			'click',
			function (e) {
				if (e.target.closest( '.yh-player__poster' )) {
					embed( player.dataset.id ); }
			}
		);

		var list = document.querySelector( '.yh-list' );
		if (list) {
			list.addEventListener(
				'click',
				function (e) {
					var item = e.target.closest( '.yh-list__item' );
					if ( ! item || item.getAttribute( 'aria-current' ) === 'true') {
						return; }
					var swap = function () {
						list.querySelectorAll( '[aria-current]' ).forEach(
							function (n) {
								n.removeAttribute( 'aria-current' ); }
						);
						item.setAttribute( 'aria-current', 'true' );
						player.dataset.id = item.dataset.id;
						title.textContent = item.dataset.title;
						embed( item.dataset.id );
					};
					// Shared-element swap where supported; instant otherwise.
					if (document.startViewTransition && ! matchMedia( '(prefers-reduced-motion: reduce)' ).matches) {
						document.startViewTransition( swap );
					} else {
						swap();
					}
					if (matchMedia( '(max-width: 1100px)' ).matches) {
						player.scrollIntoView( { behavior: 'smooth', block: 'start' } ); }
				}
			);
		}
	}

	// Lesson rail: arrow buttons and mouse drag (touch scrolls natively).
	var rail = document.querySelector( '.yh-rail' );
	if (rail) {
		document.querySelectorAll( '.yh-rail-btn' ).forEach(
			function (b) {
				b.addEventListener(
					'click',
					function () {
						var card = rail.querySelector( '.yh-branch' );
						var step = card ? card.getBoundingClientRect().width + 18 : 300;
						rail.scrollBy( { left: Number( b.dataset.dir ) * step, behavior: 'smooth' } );
					}
				);
			}
		);
		var down = false, moved = false, startX = 0, startLeft = 0;
		rail.addEventListener(
			'pointerdown',
			function (e) {
				if (e.pointerType !== 'mouse') {
					return; }
				down = true; moved = false; startX = e.clientX; startLeft = rail.scrollLeft;
			}
		);
		window.addEventListener(
			'pointermove',
			function (e) {
				if ( ! down) {
					return; }
				var dx = e.clientX - startX;
				if ( ! moved && Math.abs( dx ) > 6) {
					moved = true; rail.classList.add( 'is-drag' ); }
				if (moved) {
					rail.scrollLeft = startLeft - dx; }
			}
		);
		window.addEventListener(
			'pointerup',
			function () {
				down = false;
				if (moved) {
					setTimeout(
						function () {
									rail.classList.remove( 'is-drag' ); },
						0
					); }
			}
		);
	}
	// Ticker: a hidden copy makes the loop seamless; speed follows content length (about 40px a second).
	var tick = document.querySelector( '.yh-ticker' );
	if (tick && ! reduce) {
		var list = tick.querySelector( '.yh-ticker__list' ), copy = list.cloneNode( true );
		copy.setAttribute( 'aria-hidden', 'true' );
		copy.querySelectorAll( 'a' ).forEach(
			function (a) {
				a.tabIndex = -1; }
		);
		Array.prototype.forEach.call(
			copy.children,
			function (li) {
				list.appendChild( li ); }
		);
		tick.style.setProperty( '--yh-tick', Math.max( 30, list.scrollWidth / 2 / 40 ) + 's' );
		tick.classList.add( 'is-running' );
	}

	// Share: the system sheet where there is one, otherwise copy the link.
	document.querySelectorAll( '[data-share]' ).forEach(
		function (b) {
			b.addEventListener(
				'click',
				function () {
					var data = { title: document.title, url: location.href };
					if (navigator.share) {
						navigator.share( data ).catch( function () {} ); return; }
					navigator.clipboard.writeText( location.href ).then(
						function () {
							b.textContent = 'نُسخ الرابط'; setTimeout(
								function () {
										b.textContent = 'شارك'; },
								1800
							); }
					);
				}
			);
		}
	);

	// Event countdowns, refreshed each minute.
	var counts = document.querySelectorAll( '.yh-event__count[data-when]' );
	if (counts.length) {
		var paint = function () {
			counts.forEach(
				function (c) {
					var s = Number( c.dataset.when ) * 1000 - Date.now();
					if (s <= 0) {
						c.textContent = 'بدأت'; return; }
					var d         = Math.floor( s / 864e5 ), h = Math.floor( s % 864e5 / 36e5 );
					c.textContent = d ? 'بعد ' + d + ' يوم و' + h + ' ساعة' : 'بعد ' + h + ' ساعة';
				}
			);
		};
		paint();
		setInterval( paint, 60000 );
	}
})();
