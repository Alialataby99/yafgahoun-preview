/* Yafgahoun live layer: who-we-are cards, news reel, office feed, likes and sharing, video playlist,
   audio waveform, archive chat, events calendar and the initiative finder. Plain JS, no globals but yxLive. */
(function () {
	'use strict';

	var reduce = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var cfg    = window.yxLive || {};
	var $$     = function (sel, root) { return [].slice.call( (root || document).querySelectorAll( sel ) ); };
	var inView = function (el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight && ! document.hidden; };
	var esc    = function (t) { var d = document.createElement( 'div' ); d.textContent = t == null ? '' : String( t ); return d.innerHTML; };
	var num    = function (n) { return Number( n ).toLocaleString( 'en-US' ); };

	// Runs fn every ms while el is on screen, the tab is visible and nobody hovers or focuses inside it.
	var autoplay = function (el, ms, fn) {
		var hold = false;
		el.addEventListener( 'pointerenter', function () { hold = true; } );
		el.addEventListener( 'pointerleave', function () { hold = false; } );
		el.addEventListener( 'focusin', function () { hold = true; } );
		el.addEventListener( 'focusout', function () { hold = false; } );
		if (reduce) {
			return function () {}; }
		var id = setInterval( function () { if ( ! hold && ! el.dataset.paused && inView( el )) { fn(); } }, ms );
		return function () { clearInterval( id ); };
	};

	/* ---------- who we are (home) ---------- */
	$$( '.yh-org' ).forEach(
		function (org) {
			var cards = $$( '.yh-step', org ), tags = org.querySelector( '.yh-org__tags' ), cur = 0;
			var show  = function (i) {
				cur = i;
				org.dataset.at = cards[i].dataset.step;
				cards.forEach( function (c, k) { c.classList.toggle( 'is-on', k === i ); c.setAttribute( 'aria-pressed', k === i ? 'true' : 'false' ); } );
				var list = [];
				try {
					list = JSON.parse( cards[i].dataset.tags || '[]' ); } catch (e) {}
				tags.innerHTML = list.length ? list.map( function (t, k) { return '<li style="--i:' + k + '">' + esc( t ) + '</li>'; } ).join( '' ) : '<li>كربلاء المقدسة</li>';
			};
			cards.forEach(
				function (c, i) {
					c.addEventListener( 'click', function () { show( i ); } );
					c.addEventListener( 'pointerenter', function () { show( i ); } );
					c.addEventListener( 'focus', function () { show( i ); } );
				}
			);
			show( 0 );
			autoplay( org, 3800, function () { show( (cur + 1) % cards.length ); } );
			// Numbers count up once, the first time the section shows.
			var io = new IntersectionObserver(
				function (en) {
					if ( ! en[0].isIntersecting) {
						return; }
					io.disconnect();
					org.classList.add( 'is-in' );
					$$( '[data-count]', org ).forEach(
						function (n) {
							var to = +n.dataset.count, t0 = 0;
							if (reduce || to < 2) {
								return; }
							(function step(t) {
								t0     = t0 || t;
								var k  = Math.min( 1, (t - t0) / 1200 );
								n.textContent = num( Math.round( to * (1 - Math.pow( 1 - k, 3 )) ) );
								if (k < 1) {
									requestAnimationFrame( step ); }
							})( performance.now() );
						}
					);
				},
				{ threshold: 0.3 }
			);
			io.observe( org );
		}
	);

	/* ---------- news reel (home) ---------- */
	$$( '[data-reel]' ).forEach(
		function (reel) {
			var slides = $$( '.yh-slide', reel ), tabs = $$( '.yh-reel__tab', reel ), pause = reel.querySelector( '[data-pause]' ), cur = 0;
			if (slides.length < 2) {
				return; }
			var on = slides.map( function (s, k) { return k; } ), kind = '', nav = reel.querySelector( '.yh-reel__nav' );
			var load = function (k) { var m = slides[k].querySelector( 'img[data-src]' ); if (m) { m.src = m.dataset.src; m.removeAttribute( 'data-src' ); } };
			// Next and previous stay inside the chosen kind.
			var step = function (d) { go( on[(on.indexOf( cur ) + d + on.length) % on.length] ); };
			var go = function (i) {
				cur = i;
				load( i );
				load( on[(on.indexOf( i ) + 1) % on.length] );
				slides.forEach( function (s, k) { s.classList.toggle( 'is-on', k === cur ); s.setAttribute( 'aria-hidden', k === cur ? 'false' : 'true' ); s.inert = k !== cur; } );
				tabs.forEach( function (t, k) { t.setAttribute( 'aria-current', k === cur ? 'true' : 'false' ); t.classList.remove( 'is-run' ); void t.offsetWidth; if (k === cur) { t.classList.add( 'is-run' ); } } );
				// The queue follows, without moving the page.
				var t = tabs[cur];
				nav.scrollTo( { top: t.offsetTop - (nav.clientHeight - t.offsetHeight) / 2, left: t.offsetLeft - (nav.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' } );
			};
			tabs.forEach( function (t, k) { t.addEventListener( 'click', function () { go( k ); } ); } );
			if (pause) {
				pause.addEventListener(
					'click',
					function () {
						var off = reel.dataset.paused !== '1';
						reel.dataset.paused = off ? '1' : '';
						reel.classList.toggle( 'is-paused', off );
						pause.setAttribute( 'aria-pressed', off ? 'true' : 'false' );
						pause.setAttribute( 'aria-label', off ? 'تشغيل التنقل التلقائي' : 'إيقاف التنقل التلقائي' );
					}
				); }
			reel.addEventListener(
				'keydown',
				function (e) {
					if (e.key === 'ArrowLeft') {
						step( 1 ); }
					if (e.key === 'ArrowRight') {
						step( -1 ); }
				}
			);
			reel.addEventListener(
				'click',
				function (e) {
					var st = e.target.closest( '[data-step]' ), f = e.target.closest( '[data-reel-kind]' );
					if (st) {
						step( Number( st.dataset.step ) ); }
					if (f) {
						kind = f.dataset.reelKind;
						on   = [];
						slides.forEach( function (s, k) { var y = ! kind || s.dataset.kind === kind; tabs[k].hidden = ! y; if (y) { on.push( k ); } } );
						f.parentNode.querySelectorAll( 'button' ).forEach( function (x) { x.setAttribute( 'aria-pressed', x === f ? 'true' : 'false' ); } );
						go( on[0] );
					}
				}
			);
			// Drag or swipe the story: it follows the hand, then moves on or springs back.
			var stage = reel.querySelector( '.yh-reel__stage' ), x0 = null, moved = 0;
			stage.addEventListener( 'pointerdown', function (e) { if ( ! e.target.closest( 'button' ) && e.isPrimary) { x0 = e.clientX; moved = 0; } } );
			stage.addEventListener( 'dragstart', function (e) { e.preventDefault(); } );
			stage.addEventListener(
				'pointermove',
				function (e) {
					if (x0 === null) {
						return; }
					moved = e.clientX - x0;
					if (Math.abs( moved ) > 8) {
						stage.setPointerCapture( e.pointerId ); stage.classList.add( 'is-drag' ); }
					stage.style.setProperty( '--drag', moved * 0.35 + 'px' );
				}
			);
			var drop = function () {
				if (x0 === null) {
					return; }
				x0 = null;
				stage.classList.remove( 'is-drag' );
				stage.style.setProperty( '--drag', '0px' );
				if (Math.abs( moved ) > 50) {
					step( moved > 0 ? 1 : -1 ); } // RTL: the next story comes from the left.
			};
			stage.addEventListener( 'pointerup', drop );
			stage.addEventListener( 'pointercancel', drop );
			stage.addEventListener( 'click', function (e) { if (Math.abs( moved ) > 8) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true );
			go( 0 );
			autoplay( reel, 6500, function () { step( 1 ); } );
		}
	);

	/* ---------- likes and sharing ---------- */
	var LIKED = 'yx-liked', liked = {};
	try {
		liked = JSON.parse( localStorage.getItem( LIKED ) || '{}' ) || {}; } catch (e) {}
	$$( '[data-like]' ).forEach( function (b) { if (liked[b.dataset.like]) { b.setAttribute( 'aria-pressed', 'true' ); } } );
	document.addEventListener(
		'click',
		function (e) {
			var like = e.target.closest( '[data-like]' );
			if (like) {
				e.preventDefault();
				if (like.getAttribute( 'aria-pressed' ) === 'true' || ! cfg.like) {
					return; }
				like.setAttribute( 'aria-pressed', 'true' );
				like.classList.add( 'is-pop' );
				var n = like.querySelector( '[data-like-n]' );
				fetch( cfg.like, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': cfg.nonce }, body: JSON.stringify( { id: +like.dataset.like } ), credentials: 'same-origin' } )
					.then( function (r) { return r.ok ? r.json() : null; } )
					.then(
						function (d) {
							if (d && n) {
								$$( '[data-like="' + like.dataset.like + '"] [data-like-n]' ).forEach( function (x) { x.textContent = num( d.count ); } ); }
						}
					);
				liked[like.dataset.like] = 1;
				try {
					localStorage.setItem( LIKED, JSON.stringify( liked ) ); } catch (err) {}
				return;
			}
			var share = e.target.closest( '[data-share]' );
			if (share) {
				e.preventDefault();
				if (navigator.share && matchMedia( '(pointer: coarse)' ).matches) {
					navigator.share( { title: share.dataset.title, url: share.dataset.url } ).catch( function () {} );
					return;
				}
				var menu = share.parentNode.querySelector( '.yx-social__menu' ), open = menu.hidden;
				$$( '.yx-social__menu' ).forEach( function (m) { m.hidden = true; } );
				$$( '[data-share]' ).forEach( function (s) { s.setAttribute( 'aria-expanded', 'false' ); } );
				menu.hidden = ! open;
				share.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
				return;
			}
			var copy = e.target.closest( '.yx-social [data-copy]' );
			if (copy && navigator.clipboard) {
				e.preventDefault();
				navigator.clipboard.writeText( copy.dataset.copy ).then(
					function () {
						copy.classList.add( 'is-done' );
						setTimeout( function () { copy.classList.remove( 'is-done' ); }, 1600 );
					}
				);
				return;
			}
			if ( ! e.target.closest( '.yx-social' )) {
				$$( '.yx-social__menu' ).forEach( function (m) { m.hidden = true; } );
			}
		}
	);

	/* ---------- video playlist (home) ---------- */
	$$( '[data-playlist]' ).forEach(
		function (pl) {
			var list = pl.querySelector( '.yh-list' ), pos = pl.querySelector( '[data-pl-pos]' ), rail = pl.querySelector( '.yh-playlist__rail i' );
			var items = $$( '.yh-list__item', pl );
			var idx = function () { for (var k = 0; k < items.length; k++) { if (items[k].getAttribute( 'aria-current' ) === 'true') { return k; } } return 0; };
			var sync = function () {
				if (pos) {
					pos.textContent = num( idx() + 1 ) + ' / ' + num( items.length ); }
				var vert = list.scrollHeight > list.clientHeight + 2, max = vert ? list.scrollHeight - list.clientHeight : list.scrollWidth - list.clientWidth;
				var at = vert ? list.scrollTop : Math.abs( list.scrollLeft ), size = vert ? list.clientHeight / list.scrollHeight : list.clientWidth / list.scrollWidth;
				if (rail) {
					rail.style.setProperty( '--size', Math.min( 1, size ).toFixed( 3 ) );
					rail.style.setProperty( '--at', max > 0 ? (at / max).toFixed( 3 ) : '0' );
				}
				pl.classList.toggle( 'is-scroll', max > 2 );
			};
			$$( '[data-pl]', pl ).forEach(
				function (b) {
					b.addEventListener(
						'click',
						function () {
							var k = (idx() + +b.dataset.pl + items.length) % items.length;
							items[k].click();
							items[k].scrollIntoView( { block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' } );
							setTimeout( sync, 60 );
						}
					);
				}
			);
			list.addEventListener( 'scroll', sync, { passive: true } );
			list.addEventListener( 'click', function () { setTimeout( sync, 60 ); } );
			window.addEventListener( 'resize', sync );
			sync();
		}
	);

	/* ---------- audio waveform (home) ---------- */
	$$( '[data-deck]' ).forEach(
		function (deck) {
			var au = deck.querySelector( '[data-audio]' ), wave = deck.querySelector( '[data-wave]' );
			if ( ! au || ! wave) {
				return; }
			var tracks = $$( '.yh-track-btn' ), dur = deck.querySelector( '[data-dur]' ), next = deck.querySelector( '[data-next]' ), open = deck.querySelector( '[data-open]' ), rate = deck.querySelector( '[data-rate]' );
			var BARS = 56;
			var draw = function (seed) {
				var h = 0, out = '';
				for (var k = 0; k < seed.length; k++) {
					h = (h * 31 + seed.charCodeAt( k )) >>> 0; }
				for (var i = 0; i < BARS; i++) {
					h = (h * 1103515245 + 12345) >>> 0;
					var v = 0.25 + 0.75 * Math.abs( Math.sin( i / 3.1 + (h % 100) / 40 ) ) * (0.55 + (h % 1000) / 2200);
					out += '<i style="--h:' + v.toFixed( 3 ) + ';--k:' + i + '"></i>';
				}
				wave.innerHTML = out;
			};
			var clock = function (s) { s = Math.floor( s || 0 ); var m = Math.floor( s / 60 ), h = Math.floor( m / 60 ); return (h ? h + ':' + ('0' + m % 60).slice( -2 ) : m) + ':' + ('0' + s % 60).slice( -2 ); };
			var cur = function () { for (var k = 0; k < tracks.length; k++) { if (tracks[k].getAttribute( 'aria-current' ) === 'true') { return k; } } return 0; };
			var meta = function () {
				var k = cur(), t = tracks[k];
				draw( t ? t.dataset.title : 'yx' );
				if (next) {
					next.textContent = tracks[k + 1] ? tracks[k + 1].dataset.title : (tracks[0] ? tracks[0].dataset.title : ''); }
				if (open && t && t.dataset.url) {
					open.href = t.dataset.url; }
				if (dur) {
					dur.textContent = '--:--'; }
			};
			var paint = function () {
				var p = au.duration ? au.currentTime / au.duration : 0;
				wave.style.setProperty( '--p', p.toFixed( 4 ) );
				wave.setAttribute( 'aria-valuenow', Math.round( p * 100 ) );
				if (dur && au.duration) {
					dur.textContent = clock( au.duration ); }
			};
			var seekTo = function (x) {
				var r = wave.getBoundingClientRect(), p = Math.max( 0, Math.min( 1, (r.right - x) / r.width ) ); // RTL: start on the right.
				if (au.duration) {
					au.currentTime = p * au.duration; } else {
					au.play().catch( function () {} ); }
			};
			var drag = false;
			wave.addEventListener( 'pointerdown', function (e) { drag = true; wave.setPointerCapture( e.pointerId ); seekTo( e.clientX ); } );
			wave.addEventListener( 'pointermove', function (e) { if (drag) { seekTo( e.clientX ); } } );
			wave.addEventListener( 'pointerup', function () { drag = false; } );
			wave.addEventListener(
				'keydown',
				function (e) {
					var d = e.key === 'ArrowLeft' ? 10 : e.key === 'ArrowRight' ? -10 : 0;
					if (d && au.duration) {
						e.preventDefault(); au.currentTime = Math.max( 0, Math.min( au.duration, au.currentTime + d ) ); }
				}
			);
			$$( '[data-skip]', deck ).forEach( function (b) { b.addEventListener( 'click', function () { if (au.duration) { au.currentTime = Math.max( 0, Math.min( au.duration, au.currentTime + +b.dataset.skip ) ); } } ); } );
			var rates = [1, 1.25, 1.5, 2, 0.75], ri = 0;
			if (rate) {
				rate.addEventListener( 'click', function () { ri = (ri + 1) % rates.length; au.playbackRate = rates[ri]; rate.textContent = rates[ri] + '×'; } ); }
			au.addEventListener( 'timeupdate', paint );
			au.addEventListener( 'loadedmetadata', paint );
			au.addEventListener( 'play', function () { deck.classList.add( 'is-live' ); } );
			au.addEventListener( 'pause', function () { deck.classList.remove( 'is-live' ); } );
			au.addEventListener( 'ended', function () { var k = cur() + 1; if (tracks[k]) { tracks[k].click(); } } );
			au.addEventListener( 'ratechange', function () { if (rate) { rate.textContent = au.playbackRate + '×'; } } );
			tracks.forEach( function (t) { t.addEventListener( 'click', function () { setTimeout( meta, 0 ); } ); } );
			meta();
		}
	);

	/* ---------- archive chat (statements) ---------- */
	$$( '[data-achat]' ).forEach(
		function (box) {
			var log = box.querySelector( '[data-log]' ), form = box.querySelector( '[data-say]' ), field = form.querySelector( 'input' ), busy = false;
			var add = function (html, who) {
				var m = document.createElement( 'div' );
				m.className = 'ys-achat__msg ' + (who === 'me' ? 'is-me' : 'is-bot');
				m.innerHTML = html;
				log.appendChild( m );
				log.scrollTo( { top: log.scrollHeight, behavior: reduce ? 'auto' : 'smooth' } );
				return m;
			};
			var ask = function (q) {
				q = (q || '').trim();
				if (q.length < 2 || busy || ! cfg.ask) {
					return; }
				busy = true;
				add( '<p>' + esc( q ) + '</p>', 'me' );
				var wait = add( '<p class="ys-achat__dots" aria-label="يبحث"><i></i><i></i><i></i></p>', 'bot' );
				fetch( cfg.ask + (cfg.ask.indexOf( '?' ) > -1 ? '&' : '?') + 'q=' + encodeURIComponent( q ) + '&type=' + encodeURIComponent( box.dataset.type ) )
					.then( function (r) { return r.ok ? r.json() : []; } )
					.catch( function () { return []; } )
					.then(
						function (rows) {
							busy = false;
							if ( ! rows || ! rows.length) {
								wait.innerHTML = '<p>لم أجد بياناً بهذه الكلمات. جرّب كلمة أخرى، أو تصفّح البيانات بحسب السنة.</p>';
								return;
							}
							var first = rows[0], more = rows.slice( 1, 4 );
							wait.innerHTML = '<p class="ys-achat__label">أقرب بيان:</p>' +
								'<h4><a href="' + esc( first.url ) + '">' + esc( first.title ) + '</a></h4>' +
								((first.answer || first.text) ? '<blockquote>' + esc( first.answer || first.text ) + '</blockquote>' : '') +
								'<a class="ys-achat__src" href="' + esc( first.url ) + '">النص الكامل للبيان</a>' +
								(more.length ? '<p class="ys-achat__label">بيانات قريبة:</p><ul>' + more.map( function (r) { return '<li><a href="' + esc( r.url ) + '">' + esc( r.title ) + '</a></li>'; } ).join( '' ) + '</ul>' : '');
							log.scrollTo( { top: wait.offsetTop - 12, behavior: reduce ? 'auto' : 'smooth' } );
						}
					);
			};
			form.addEventListener( 'submit', function (e) { e.preventDefault(); ask( field.value ); field.value = ''; } );
			$$( '[data-q]', box ).forEach( function (b) { b.addEventListener( 'click', function () { ask( b.dataset.q ); } ); } );
		}
	);

	/* ---------- events calendar ---------- */
	$$( '[data-cal]' ).forEach(
		function (cal) {
			var sec = cal.closest( '[data-cal-items]' ), items = [];
			try {
				items = JSON.parse( sec.dataset.calItems || '[]' ).map( function (e) { var p = e.day.split( '-' ); e.d = new Date( +p[0], p[1] - 1, +p[2] ); return e; } ); } catch (err) {}
			var grid = cal.querySelector( '[data-cal-grid]' ), title = cal.querySelector( '[data-cal-title]' ), note = cal.querySelector( '[data-cal-note]' ), count = cal.querySelector( '[data-cal-count]' );
			var today = new Date(), view = items.length ? new Date( items[0].d.getFullYear(), items[0].d.getMonth(), 1 ) : new Date( today.getFullYear(), today.getMonth(), 1 );
			var fmtM = new Intl.DateTimeFormat( 'ar-IQ-u-nu-latn', { month: 'long', year: 'numeric' } );
			var same = function (a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); };
			var cards = $$( '.ys-ev > li', sec );
			var pick = function (day) {
				var hits = items.filter( function (e) { return same( e.d, day ); } );
				$$( '.is-pick', grid ).forEach( function (c) { c.classList.remove( 'is-pick' ); } );
				var cell = grid.querySelector( '[data-day="' + day.getDate() + '"]' );
				if (cell) {
					cell.classList.add( 'is-pick' ); }
				if ( ! hits.length) {
					return; }
				note.innerHTML = hits.map(
					function (e) {
						return '<div class="ys-cal__hit"><a href="' + esc( e.url ) + '">' + esc( e.title ) + '</a><small>' + esc( e.label ) + (e.place ? ' · ' + esc( e.place ) : '') + '</small>' +
						'<button type="button" class="ys-chipbtn ys-chipbtn--gold" data-bot-open="event" data-bot-topic="' + esc( e.title ) + '">سجّل الآن</button></div>';
					}
				).join( '' );
				cards.forEach( function (c) { c.classList.toggle( 'is-picked', hits.some( function (e) { return e.title === c.dataset.title; } ) ); } );
			};
			var render = function () {
				var y = view.getFullYear(), m = view.getMonth(), first = new Date( y, m, 1 ), days = new Date( y, m + 1, 0 ).getDate();
				var lead = (first.getDay() + 1) % 7; // Week starts on Saturday.
				var html = '', inMonth = 0;
				for (var k = 0; k < lead; k++) {
					html += '<span class="is-pad"></span>'; }
				for (var d = 1; d <= days; d++) {
					var date = new Date( y, m, d ), hit = items.filter( function (e) { return same( e.d, date ); } ).length;
					inMonth += hit;
					html += hit ? '<button type="button" class="is-ev' + (same( date, today ) ? ' is-today' : '') + '" data-day="' + d + '" aria-label="' + esc( d + ': ' + hit + ' فعالية' ) + '">' + num( d ) + '<i></i></button>' :
						'<span' + (same( date, today ) ? ' class="is-today"' : '') + ' data-day="' + d + '">' + num( d ) + '</span>';
				}
				grid.innerHTML = html;
				title.textContent = fmtM.format( view );
				count.textContent = num( inMonth );
				count.nextElementSibling.textContent = inMonth ? (inMonth === 1 ? 'فعالية هذا الشهر. اختر يومها المعلّم.' : 'فعاليات هذا الشهر. اختر يوماً معلّماً.') : 'لا فعاليات معلنة في هذا الشهر بعد.';
				$$( '.ys-cal__hit', note ).forEach( function (h) { h.remove(); } );
			};
			// The next few events, each a click away from its day in the calendar.
			var up = cal.querySelector( '[data-cal-up] ol' );
			if (up) {
				up.innerHTML = items.slice( 0, 4 ).map(
					function (e, k) {
						return '<li style="--i:' + k + '"><button type="button" data-jump="' + k + '"><b>' + num( e.d.getDate() ) + '</b><span>' + esc( e.title ) + '<small>' + (e.left ? 'بعد ' + num( e.left ) + ' يوم' : 'اليوم') + '</small></span></button></li>';
					}
				).join( '' );
				up.addEventListener(
					'click',
					function (ev) {
						var b = ev.target.closest( '[data-jump]' );
						if ( ! b) {
							return; }
						var e = items[+b.dataset.jump];
						view = new Date( e.d.getFullYear(), e.d.getMonth(), 1 );
						render();
						pick( e.d );
					}
				);
			}
			grid.addEventListener( 'click', function (e) { var b = e.target.closest( '.is-ev' ); if (b) { pick( new Date( view.getFullYear(), view.getMonth(), +b.dataset.day ) ); } } );
			$$( '[data-cal-move]', cal ).forEach( function (b) { b.addEventListener( 'click', function () { view = new Date( view.getFullYear(), view.getMonth() + +b.dataset.calMove, 1 ); note.innerHTML = '<b data-cal-count>0</b><span></span>'; count = note.querySelector( '[data-cal-count]' ); render(); } ); } );
			render();
		}
	);

	/* ---------- FAQ topics ---------- */
	$$( '.ys-faq__topics' ).forEach(
		function (g) {
			var sec = g.closest( '.ys-faq' ), all = sec.querySelector( '.ys-faq__all' );
			g.addEventListener(
				'click',
				function (e) {
					var b = e.target.closest( '[data-topic]' );
					if ( ! b) {
						return; }
					$$( '[data-topic]', g ).forEach( function (x) { x.setAttribute( 'aria-pressed', x === b ? 'true' : 'false' ); } );
					var t = b.dataset.topic;
					$$( 'details[data-topic]', sec ).forEach(
						function (d) {
							d.classList.toggle( 'is-off', t !== '' && d.dataset.topic !== t );
							if (t) {
								d.classList.toggle( 'is-more', false ); } // A topic shows all of its questions.
						}
					);
					if (all && t) {
						all.hidden = true; }
				}
			);
		}
	);

	/* ---------- initiative finder ---------- */
	$$( '[data-finder]' ).forEach(
		function (f) {
			var items = [], out = f.querySelector( '[data-out]' ), gov = f.querySelector( '[data-gov]' ), chips = $$( '[data-words]', f );
			try {
				items = JSON.parse( f.dataset.items || '[]' ); } catch (err) {}
			var run = function () {
				var on = chips.filter( function (c) { return c.getAttribute( 'aria-pressed' ) === 'true'; } );
				var g  = gov ? gov.value : '';
				if ( ! on.length && ! g) {
					out.innerHTML = '<p class="ys-finder__hint">اختر اهتماماً واحداً أو أكثر.</p>';
					return;
				}
				var re = on.length ? new RegExp( on.map( function (c) { return c.dataset.words; } ).join( '|' ) ) : null;
				var scored = items.map(
					function (it) {
						var s = 0, hay = it.title + ' ' + it.text;
						if (re) {
							s += (hay.match( new RegExp( re.source, 'g' ) ) || []).length; }
						if (g && it.place && it.place.indexOf( g ) > -1) {
							s += 2; }
						return { it: it, s: s };
					}
				).filter( function (x) { return x.s > 0; } ).sort( function (a, b) { return b.s - a.s; } ).slice( 0, 3 );
				if ( ! scored.length) {
					out.innerHTML = '<p class="ys-finder__hint">لا مبادرة مطابقة الآن' + (g ? ' في ' + esc( g ) : '') + '. اقترح واحدة وسنتواصل معك.</p>' +
						'<button type="button" class="ys-chipbtn ys-chipbtn--gold" data-bot-open="service" data-bot-topic="contact">اقترح مبادرة</button>';
					return;
				}
				out.innerHTML = scored.map(
					function (x, k) {
						var it = x.it;
						return '<article class="ys-finder__hit" style="--i:' + k + '">' + (it.img ? '<img src="' + esc( it.img ) + '" alt="" loading="lazy">' : '<span class="ys-finder__ph"></span>') +
						'<div><a href="' + esc( it.url ) + '">' + esc( it.title ) + '</a><small>' + esc( it.when ? 'يبدأ ' + it.when : (it.place || 'برنامج مستمر') ) + '</small></div>' +
						'<button type="button" class="ys-chipbtn ys-chipbtn--gold" data-bot-open="event" data-bot-topic="' + esc( it.title ) + '">سجّل</button></article>';
					}
				).join( '' );
			};
			chips.forEach( function (c) { c.addEventListener( 'click', function () { c.setAttribute( 'aria-pressed', c.getAttribute( 'aria-pressed' ) === 'true' ? 'false' : 'true' ); run(); } ); } );
			if (gov) {
				gov.addEventListener( 'change', run ); }
			run();
		}
	);
})();
