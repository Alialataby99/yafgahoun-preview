/* Yafgahoun sections: reveal, counters, tabs, rails, journey, network map, stories, newsroom,
   services guide, services index, request states, FAQ search, countdowns, tilt and the contact wizard.
   window.yxSections.init(root) runs them on a container (also used by the Elementor editor). */
(function () {
	'use strict';

	var reduce = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var fmt    = new Intl.NumberFormat( 'ar' );
	var esc    = function (t) {
		var d = document.createElement( 'span' ); d.textContent = t == null ? '' : String( t ); return d.innerHTML;
	};
	var once   = function (el, cb, margin) {
		if ( ! ('IntersectionObserver' in window)) {
			cb(); return; }
		var io = new IntersectionObserver(
			function (en) {
				if (en.some( function (x) { return x.isIntersecting; } )) {
					io.disconnect(); cb(); }
			},
			{ rootMargin: margin || '0px 0px -12% 0px' }
		);
		io.observe( el );
	};
	var json   = function (root, sel) {
		var n = root.querySelector( sel );
		try {
			return n ? JSON.parse( n.textContent ) : null; } catch (e) {
			return null; }
	};

	var mods = {};

	// Numbers count up once, when they show.
	mods.count = function (el) {
		var nums = el.querySelectorAll( '[data-count]' );
		if (reduce || ! nums.length) {
			return; }
		nums.forEach( function (n) { n.textContent = fmt.format( 0 ); } );
		once(
			el,
			function () {
				nums.forEach(
					function (n, i) {
						var end = Number( n.dataset.count ), t0 = performance.now() + i * 120, dur = 1600;
						var step = function (now) {
							var p = Math.max( 0, Math.min( 1, (now - t0) / dur ) ), e = 1 - Math.pow( 1 - p, 4 );
							n.textContent = fmt.format( Math.round( end * e ) );
							if (p < 1) {
								requestAnimationFrame( step ); }
						};
						requestAnimationFrame( step );
					}
				);
			}
		);
	};

	// Tabs with a sliding ink and arrow keys.
	mods.tabs = function (el) {
		var list = el.querySelector( '[role="tablist"]' ), tabs = [].slice.call( el.querySelectorAll( '[role="tab"]' ) ), ink = el.querySelector( '.ys-tabs__ink' );
		var place = function (t) {
			if ( ! ink) {
				return; }
			var lr = list.getBoundingClientRect(), r = t.getBoundingClientRect();
			ink.style.inlineSize = r.width + 'px';
			ink.style.transform = 'translateX(' + (r.left - lr.left) + 'px)';
			ink.style.insetInlineStart = 'auto';
			ink.style.left = '0';
		};
		var pick = function (t, focus) {
			tabs.forEach(
				function (x) {
					var on = x === t;
					x.setAttribute( 'aria-selected', on ? 'true' : 'false' );
					x.tabIndex = on ? 0 : -1;
					var p = document.getElementById( x.getAttribute( 'aria-controls' ) );
					if (p) {
						p.hidden = ! on;
						if (on) {
							init( p ); } }
				}
			);
			place( t );
			if (focus) {
				t.focus(); }
		};
		tabs.forEach(
			function (t, i) {
				t.addEventListener( 'click', function () { pick( t ); } );
				t.addEventListener(
					'keydown',
					function (e) {
						var d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; // RTL: left is next.
						if (d) {
							e.preventDefault(); pick( tabs[(i + d + tabs.length) % tabs.length], true ); }
					}
				);
			}
		);
		var cur = tabs.filter( function (t) { return t.getAttribute( 'aria-selected' ) === 'true'; } )[0] || tabs[0];
		if (cur) {
			var again = function () { place( tabs.filter( function (t) { return t.tabIndex === 0; } )[0] ); };
			requestAnimationFrame( again );
			// Widths change when the web font arrives or the panel reflows: keep the ink under its tab.
			if (document.fonts && document.fonts.ready) {
				document.fonts.ready.then( again ); }
			if (window.ResizeObserver) {
				new ResizeObserver( again ).observe( list ); } else {
				window.addEventListener( 'resize', again ); }
		}
	};

	// Sideways rail: drag with the pointer, arrows, progress line.
	mods.rail = function (el) {
		var tr = el.querySelector( '.ys-rail__track' ), bar = el.querySelector( '.ys-rail__progress' ), prev = el.querySelector( '.ys-rail__prev' ), next = el.querySelector( '.ys-rail__next' );
		if ( ! tr) {
			return; }
		var sync = function () {
			var max = tr.scrollWidth - tr.clientWidth, pos = Math.abs( tr.scrollLeft );
			var p = max > 0 ? pos / max : 1;
			if (bar) {
				bar.style.setProperty( '--p', (0.15 + 0.85 * p).toFixed( 3 ) ); }
			if (prev) {
				prev.disabled = pos < 4; }
			if (next) {
				next.disabled = max - pos < 4; }
			el.querySelector( '.ys-rail__bar' ).hidden = max <= 4;
			el.classList.toggle( 'is-over', max > 4 );
			el.classList.toggle( 'is-end', max > 4 && max - pos < 4 );
		};
		// A soft spotlight walks across the tiles; when they overflow, the rail also drifts on its own.
		var tiles = [].slice.call( tr.children ), lit = -1, hover = false;
		el.addEventListener( 'pointerenter', function () { hover = true; } );
		el.addEventListener( 'pointerleave', function () { hover = false; } );
		if ( ! reduce && tiles.length > 1) {
			setInterval(
				function () {
					if (hover || document.hidden || ! el.offsetParent) {
						return; }
					var r = el.getBoundingClientRect();
					if (r.bottom < 0 || r.top > window.innerHeight) {
						return; }
					if (tiles[lit]) {
						tiles[lit].classList.remove( 'is-pulse' ); }
					lit = (lit + 1) % tiles.length;
					tiles[lit].classList.add( 'is-pulse' );
					var max = tr.scrollWidth - tr.clientWidth;
					if (max > 4) {
						var t = tiles[lit], tr0 = tr.getBoundingClientRect(), tb = t.getBoundingClientRect();
						if (tb.left < tr0.left || tb.right > tr0.right) {
							tr.scrollBy( { left: tb.left < tr0.left ? tb.left - tr0.left - 8 : tb.right - tr0.right + 8, behavior: 'smooth' } ); }
					}
				},
				2600
			);
		}
		var step = function (dir) {
			var tile = tr.querySelector( 'li' ), w = tile ? tile.getBoundingClientRect().width + 14 : 300;
			tr.scrollBy( { left: -dir * w, behavior: reduce ? 'auto' : 'smooth' } ); // RTL: next goes left.
		};
		if (prev) {
			prev.addEventListener( 'click', function () { step( -1 ); } ); }
		if (next) {
			next.addEventListener( 'click', function () { step( 1 ); } ); }
		tr.addEventListener( 'scroll', sync, { passive: true } );
		window.addEventListener( 'resize', sync );
		var down = false, x0 = 0, s0 = 0, moved = false;
		tr.addEventListener(
			'pointerdown',
			function (e) {
				if (e.pointerType !== 'mouse') {
					return; }
				down = true; moved = false; x0 = e.clientX; s0 = tr.scrollLeft;
			}
		);
		window.addEventListener(
			'pointermove',
			function (e) {
				if ( ! down) {
					return; }
				var dx = e.clientX - x0;
				if (Math.abs( dx ) > 4) {
					moved = true; tr.classList.add( 'is-drag' ); }
				tr.scrollLeft = s0 - dx;
			}
		);
		window.addEventListener( 'pointerup', function () { down = false; tr.classList.remove( 'is-drag' ); } );
		tr.addEventListener( 'click', function (e) { if (moved) { e.preventDefault(); moved = false; } }, true );
		tr.addEventListener(
			'keydown',
			function (e) {
				if (e.key === 'ArrowLeft') {
					e.preventDefault(); step( 1 ); }
				if (e.key === 'ArrowRight') {
					e.preventDefault(); step( -1 ); }
			}
		);
		sync();
	};

	// Journey chart: the line and area draw with scroll, stages pop in; hover, focus or the auto tour shows each stage.
	mods.journey = function (el) {
		var chart = el.querySelector( '.ys-chart' );
		if ( ! chart) {
			return; }
		var pts = [].slice.call( chart.querySelectorAll( '.ys-chart__pt' ) ), legs = [].slice.call( chart.querySelectorAll( '.ys-chart__legend li' ) );
		var n = pts.length, cur = -1, user = false, tour = 0;
		var on = function (i) {
			cur = i;
			chart.classList.toggle( 'has-on', i > -1 );
			pts.forEach( function (p, k) { p.classList.toggle( 'is-on', k === i ); } );
			legs.forEach( function (l, k) { l.classList.toggle( 'is-on', k === i ); } );
		};
		var tick = function () {
			var r = el.getBoundingClientRect(), vh = window.innerHeight;
			var p = reduce ? 1 : Math.max( 0, Math.min( 1, (vh * 0.9 - r.top) / (r.height * 0.7) ) );
			chart.style.setProperty( '--p', p.toFixed( 3 ) );
			pts.forEach( function (s, i) { var lit = p >= (i + 0.5) / n; s.classList.toggle( 'is-lit', lit ); legs[i].classList.toggle( 'is-lit', lit ); } );
			if (p >= 1 && ! chart.classList.contains( 'is-done' )) {
				chart.classList.add( 'is-done' );
				if ( ! reduce) {
					tour = setInterval(
						function () {
							if (user || document.hidden) {
								return; }
							var b = chart.getBoundingClientRect();
							if (b.bottom > 0 && b.top < window.innerHeight) {
								on( (cur + 1) % n ); }
						},
						2400
					); }
			}
		};
		var hold = function (i) { user = true; on( i ); };
		var free = function () { user = false; on( -1 ); };
		pts.concat( legs ).forEach(
			function (x) {
				var i = +x.dataset.i;
				x.addEventListener( 'pointerenter', function () { hold( i ); } );
				x.addEventListener( 'pointerleave', free );
				x.addEventListener( 'focus', function () { hold( i ); } );
				x.addEventListener( 'blur', free );
				x.addEventListener( 'click', function () { hold( i ); } );
			}
		);
		var raf = 0;
		window.addEventListener( 'scroll', function () { if ( ! raf) { raf = requestAnimationFrame( function () { raf = 0; tick(); } ); } }, { passive: true } );
		tick();
	};

	// «مفتوح الآن» from an office's days and hours, in Iraq time: true, false, or null when hours are not set.
	var openNow = function (o) {
		if ( ! o.open || ! o.close || ! o.days) {
			return null; }
		var now = new Date( new Date().toLocaleString( 'en-US', { timeZone: 'Asia/Baghdad' } ) );
		var hm  = ('0' + now.getHours()).slice( -2 ) + ':' + ('0' + now.getMinutes()).slice( -2 );
		return o.days.split( ',' ).map( function (d) { return d.trim(); } ).indexOf( String( now.getDay() ) ) > -1 && hm >= o.open && hm < o.close;
	};
	var newsLink = function (n) {
		return '<a class="ym__news" href="' + esc( n.url ) + '" data-overlay="preview" data-card="' + esc( JSON.stringify( n ) ).replace( /"/g, '&quot;' ) + '">' + (n.img ? '<img src="' + esc( n.img ) + '" alt="" loading="lazy" width="56" height="56">' : '') + '<span><small>' + esc( n.kind + '، ' + n.meta ) + '</small>' + esc( n.title ) + '</span></a>';
	};

	// The map of Iraq: pick a governorate by pointer, touch or arrow keys; it answers with a «yx:gov» event.
	mods.map = function (el) {
		var data = json( el, '.ym__data' ) || [], by = {}, svg = el.querySelector( '.ym__svg' ), body = el.querySelector( '.ym__body' ), panel = el.querySelector( '.ym__panel' );
		var stage = el.querySelector( '.ym__stage' ), pins = el.querySelector( '.ym__pins' ), cur = el.dataset.hq;
		data.forEach( function (d) { by[d.key] = d; } );
		var node = function (k) { return svg.querySelector( '[data-gov="' + k + '"]' ); };
		var paint = function (d) {
			var open = openNow( d ), state = d.office === null ? 'لا ممثلية معلنة بعد' : (d.hq ? 'المقرّ الرئيس' : 'ممثلية') + (open === null ? '' : open ? '، مفتوحة الآن' : '، مغلقة الآن');
			if (d.hq) {
				state = state.replace( 'مفتوحة', 'مفتوح' ).replace( 'مغلقة', 'مغلق' ); }
			body.innerHTML = '<p class="ym__name"><strong>' + esc( d.name ) + '</strong><span class="ym__state' + (open ? ' is-open' : '') + '">' + esc( state ) + '</span></p>' + (d.news[0] ? newsLink( d.news[0] ) : '<p class="ym__none">لا أخبار منشورة من هذه المحافظة بعد.</p>');
			var all = panel.querySelector( '[data-all]' );
			all.href        = el.dataset.news + '#gov-' + d.key;
			all.textContent = d.n ? 'أخبار المحافظة (' + fmt.format( d.n ) + ')' : 'كل الأخبار';
			panel.querySelector( '[data-bot-open]' ).textContent = d.hq || d.office === null ? 'راسل المقرّ' : 'راسل الممثلية';
		};
		var pick = el.yxPick = function (k) {
			if ( ! by[k]) {
				return; }
			cur = k;
			svg.querySelectorAll( '.ym__gov' ).forEach(
				function (g) {
					var on = g.dataset.gov === k;
					g.classList.toggle( 'is-on', on );
					g.setAttribute( 'aria-pressed', on ? 'true' : 'false' );
					g.setAttribute( 'tabindex', on ? '0' : '-1' );
				}
			);
			svg.querySelectorAll( '[data-to]' ).forEach( function (l) { l.classList.toggle( 'is-on', l.dataset.to === k ); } );
			svg.querySelectorAll( '[data-pin]' ).forEach(
				function (p) {
					p.classList.toggle( 'is-on', p.dataset.pin === k );
					if (p.dataset.pin === k) {
						pins.appendChild( p ); } // Its name draws above the others.
				}
			);
			if (body) {
				paint( by[k] ); }
			el.dispatchEvent( new CustomEvent( 'yx:gov', { detail: by[k], bubbles: true } ) );
		};

		// The tour visits the offices that have news, until the visitor touches the map or stops it.
		var stops = data.filter( function (d) { return d.office !== null && d.n; } ), at = 0, hold = false, timer = 0, seen = false, btn = el.querySelector( '.ym__tour' );
		var stop = function () { clearInterval( timer ); timer = 0; if (btn) { btn.setAttribute( 'aria-pressed', 'true' ); btn.firstElementChild.textContent = 'شغّل الجولة'; } };
		var run = function () {
			btn.setAttribute( 'aria-pressed', 'false' );
			btn.firstElementChild.textContent = 'أوقف الجولة';
			clearInterval( timer );
			timer = setInterval( function () { if ( ! hold && seen && ! document.hidden && ! document.querySelector( 'dialog[open]' )) { at = (at + 1) % stops.length; pick( stops[at].key ); } }, 4200 );
		};
		if (btn && stops.length > 1) {
			btn.hidden = false;
			new IntersectionObserver( function (en) { seen = en[0].isIntersecting; }, { threshold: 0.35 } ).observe( el );
			el.addEventListener( 'pointerenter', function () { hold = true; } );
			el.addEventListener( 'pointerleave', function () { hold = false; } );
			el.addEventListener( 'focusin', function () { hold = true; } );
			el.addEventListener( 'focusout', function () { hold = false; } );
			btn.addEventListener( 'click', function () { if (timer) { stop(); } else { run(); } } );
			if (reduce) {
				stop(); } else {
				run(); }
		}
		svg.addEventListener(
			'click',
			function (e) {
				var g = e.target.closest( '[data-gov]' );
				if (g) {
					if (btn) {
						stop(); }
					pick( g.dataset.gov ); }
			}
		);
		// Arrows go to the nearest governorate in that direction.
		svg.addEventListener(
			'keydown',
			function (e) {
				var g = e.target.closest( '[data-gov]' ), v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
				if ( ! g) {
					return; }
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault(); pick( g.dataset.gov ); return; }
				if ( ! v) {
					return; }
				e.preventDefault();
				var me = by[g.dataset.gov], best = null, score = Infinity;
				data.forEach(
					function (d) {
						var dx = d.x - me.x, dy = d.y - me.y, along = dx * v[0] + dy * v[1], off = Math.abs( dx * v[1] ) + Math.abs( dy * v[0] );
						if (d !== me && along > 4 && along + off * 2 < score) {
							score = along + off * 2; best = d; }
					}
				);
				if (best) {
					if (btn) {
						stop(); }
					pick( best.key ); node( best.key ).focus(); }
			}
		);
		// The name of the governorate under the pointer, and a slight lean toward it.
		svg.addEventListener(
			'pointerover',
			function (e) {
				var g = e.target.closest( '[data-gov]' );
				svg.querySelectorAll( '.ym__pin.is-near' ).forEach( function (p) { p.classList.remove( 'is-near' ); } );
				if (g) {
					svg.querySelector( '[data-pin="' + g.dataset.gov + '"]' ).classList.add( 'is-near' ); }
			}
		);
		if ( ! reduce && window.matchMedia( '(hover: hover)' ).matches) {
			stage.addEventListener(
				'pointermove',
				function (e) {
					var r = stage.getBoundingClientRect();
					stage.style.setProperty( '--rx', ((e.clientY - r.top) / r.height - .5) * -9 + 'deg' );
					stage.style.setProperty( '--ry', ((e.clientX - r.left) / r.width - .5) * 11 + 'deg' );
				}
			);
			stage.addEventListener( 'pointerleave', function () { stage.style.setProperty( '--rx', '0deg' ); stage.style.setProperty( '--ry', '0deg' ); svg.querySelectorAll( '.is-near' ).forEach( function (p) { p.classList.remove( 'is-near' ); } ); } );
		}
		once( el, function () { el.classList.add( 'is-in' ); }, '0px 0px -5% 0px' );
		if (body) {
			paint( by[cur] ); }
	};

	mods.network = function (el) {
		var cards = el.querySelectorAll( '.ys-office__card' ), btns = el.querySelectorAll( '.ys-govs button' ), map = el.querySelector( '.ym' ), news = el.querySelector( '[data-gov-news]' );
		if (map && ! map.dataset.yxReady) {
			map.dataset.yxReady = '1'; mods.map( map ); }
		var data = map ? json( map, '.ym__data' ) || [] : [];
		var show = function (i, d) {
			i = i === null ? 'none' : String( i );
			cards.forEach( function (c) { c.hidden = c.dataset.card !== i; } );
			btns.forEach( function (b) { b.setAttribute( 'aria-pressed', b.dataset.office === i ? 'true' : 'false' ); } );
			if (d) {
				el.querySelector( '[data-none]' ).textContent = d.name;
				news.hidden    = ! d.news.length;
				news.innerHTML = d.news.length ? '<h4>آخر ما جرى فيها</h4>' + d.news.slice( 0, 2 ).map( newsLink ).join( '' ) : '';
			}
		};
		el.addEventListener( 'yx:gov', function (e) { show( e.detail.office, e.detail ); } );
		el.addEventListener(
			'click',
			function (e) {
				var t = e.target.closest( '.ys-govs [data-office]' );
				if ( ! t) {
					return; }
				var d = data.filter( function (x) { return String( x.office ) === t.dataset.office; } )[0];
				if (d) {
					map.yxPick( d.key ); } else {
					show( t.dataset.office ); }
			}
		);
		if (map) {
			map.yxPick( map.dataset.hq ); }
		cards.forEach(
			function (c) {
				var badge = c.querySelector( '.ys-open' ), open = badge ? openNow( c.dataset ) : null;
				if (open === null) {
					return; }
				badge.dataset.state = open ? 'open' : 'closed';
				badge.querySelector( 'span' ).textContent = open ? 'مفتوح الآن، حتى ' + c.dataset.close : 'مغلق الآن، الدوام ' + c.dataset.open + ' إلى ' + c.dataset.close;
			}
		);
	};

	// Stories viewer: progress bars, tap sides, swipe down or Escape to close.
	mods.stories = function (el) {
		var data = json( el, '.ys-stories__data' ) || [], dlg = el.querySelector( '.ys-viewer' ), bars = el.querySelector( '.ys-viewer__bars' );
		if ( ! dlg || ! data.length || ! dlg.showModal) {
			return; }
		var img = dlg.querySelector( 'img' ), cap = dlg.querySelector( 'figcaption' ), cur = 0, timer = 0, DUR = 5200;
		bars.innerHTML = data.map( function () { return '<span><i></i></span>'; } ).join( '' );
		var spans = bars.querySelectorAll( 'span' ), row = el.querySelector( '.ys-stories__rings' );
		// The ends fade only where there is more to see, and the arrows leave when everything fits.
		var edges = function () {
			var x = Math.abs( row.scrollLeft ), max = row.scrollWidth - row.clientWidth;
			el.classList.toggle( 'has-more', max > 4 );
			el.classList.toggle( 'at-start', x < 4 );
			el.classList.toggle( 'at-end', x > max - 4 );
		};
		row.addEventListener( 'scroll', edges, { passive: true } );
		new ResizeObserver( edges ).observe( row );
		var show = function (i) {
			if (i < 0) {
				i = 0; }
			if (i >= data.length) {
				dlg.close(); return; }
			cur = i;
			var s = data[i];
			img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
			img.src = s.img;
			cap.innerHTML = '<b>' + esc( s.kind ) + (s.place ? ' · ' + esc( s.place ) : '') + ' · ' + esc( s.date ) + '</b><strong>' + esc( s.title ) + '</strong><p>' + esc( s.text ) + '</p><a href="' + esc( s.url ) + '">اقرأ الخبر</a>' + (s.demo ? '<p><small>محتوى تجريبي · صورة تعبيرية</small></p>' : '');
			spans.forEach(
				function (b, k) {
					b.className = k < i ? 'is-done' : '';
					var bar = b.querySelector( 'i' ); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
					if (k === i) {
						b.className = 'is-now'; }
				}
			);
			var ring = el.querySelector( '[data-story="' + i + '"]' );
			if (ring) {
				ring.classList.add( 'is-seen' ); }
			clearTimeout( timer );
			if ( ! reduce) {
				dlg.style.setProperty( '--dur', DUR + 'ms' ); timer = setTimeout( function () { show( cur + 1 ); }, DUR ); }
		};
		el.addEventListener(
			'click',
			function (e) {
				var b = e.target.closest( '[data-story]' ), sl = e.target.closest( '[data-slide]' );
				if (sl) {
					row.scrollBy( { left: -sl.dataset.slide * row.clientWidth * 0.7, behavior: reduce ? 'auto' : 'smooth' } ); }
				if (b) {
					dlg.showModal(); show( Number( b.dataset.story ) ); }
			}
		);
		dlg.querySelector( '.ys-viewer__next' ).addEventListener( 'click', function () { show( cur + 1 ); } );
		dlg.querySelector( '.ys-viewer__prev' ).addEventListener( 'click', function () { show( cur - 1 ); } );
		dlg.querySelector( '.ys-viewer__close' ).addEventListener( 'click', function () { dlg.close(); } );
		dlg.addEventListener( 'close', function () { clearTimeout( timer ); } );
		dlg.addEventListener( 'keydown', function (e) { if (e.key === 'ArrowLeft') { show( cur + 1 ); } if (e.key === 'ArrowRight') { show( cur - 1 ); } } );
		var y0 = null;
		dlg.addEventListener( 'touchstart', function (e) { y0 = e.touches[0].clientY; }, { passive: true } );
		dlg.addEventListener( 'touchend', function (e) { if (y0 !== null && e.changedTouches[0].clientY - y0 > 90) { dlg.close(); } y0 = null; } );
	};

	// Newsroom: filter by kind in place (with a view transition), switch mosaic / timeline.
	mods.news = function (el) {
		var grid = el.querySelector( '.ys-bento' ), cards = [].slice.call( grid.children ), find = el.querySelector( '[data-find]' ), where = el.querySelector( 'select[data-where]' ), none = el.querySelector( '.ys-news__none' ), kind = '';
		var plain = function (t) {
			return t.replace( /[\u064B-\u0652\u0640]/g, '' ).replace( /[أإآ]/g, 'ا' ).replace( /ة/g, 'ه' ).replace( /ى/g, 'ي' ).toLowerCase(); };
		var words = cards.map( function (c) { return plain( c.textContent ); } );
		var swap = function (fn) {
			if (document.startViewTransition && ! reduce) {
				document.startViewTransition( fn ); } else {
				fn(); }
		};
		// Shapes that always fill their rows (same rule as yx_mosaic() in PHP).
		var mosaic = function (n) {
			var out = [], tail = [[], ['full'], ['wide', 'wide'], ['wide', 'std', 'std'], ['std', 'std', 'std', 'std'], ['lead', 'std', 'std', 'std', 'std'], ['wide', 'wide', 'std', 'std', 'std', 'std']];
			for ( ; n >= 7; n -= 7) {
				out.push( 'lead', 'std', 'std', 'std', 'std', 'wide', 'wide' ); }
			return out.concat( tail[n] );
		};
		var apply = function () {
			var q = plain( find.value.trim() ), show = cards.filter( function (c, i) { return ( ! kind || c.dataset.kind === kind) && ( ! where.value || c.dataset.where === where.value) && ( ! q || words[i].indexOf( q ) > -1); } ), shape = mosaic( show.length );
			cards.forEach(
				function (c) {
					var i = show.indexOf( c );
					c.className = 'ys-b' + (i < 0 ? ' is-hidden' : ' ys-b--' + shape[i]) + (c.querySelector( 'img' ) ? '' : ' ys-b--text');
				}
			);
			none.hidden = show.length > 0;
			el.querySelectorAll( '.ys-filter button' ).forEach( function (b) { b.setAttribute( 'aria-pressed', b.dataset.kind === kind ? 'true' : 'false' ); } );
		};
		el.addEventListener(
			'click',
			function (e) {
				var f = e.target.closest( '.ys-filter [data-kind]' ), v = e.target.closest( '.ys-view [data-view]' );
				if (f) {
					kind = f.dataset.kind; swap( apply ); }
				if (e.target.closest( '[data-reset]' )) {
					kind = ''; find.value = ''; where.value = ''; swap( apply ); }
				if (v) {
					swap(
						function () {
							el.querySelectorAll( '.ys-view button' ).forEach( function (b) { b.setAttribute( 'aria-pressed', b === v ? 'true' : 'false' ); } );
							grid.dataset.view = v.dataset.view;
						}
					);
				}
			}
		);
		find.addEventListener( 'input', apply ); // Typing answers at once, with no transition.
		where.addEventListener( 'change', function () { swap( apply ); } );
		// «أخبار المحافظة» on any map lands here with #gov-….
		var hash = function () {
			var k = (location.hash.match( /^#gov-(\w+)$/ ) || [])[1];
			if (k) {
				where.value = [].some.call( where.options, function (o) { return o.value === k; } ) ? k : '';
				apply();
				el.scrollIntoView( { behavior: reduce ? 'auto' : 'smooth' } );
			}
		};
		window.addEventListener( 'hashchange', hash );
		hash();
	};

	// Media rooms: one open at a time; pointing at a room on a desktop opens it too.
	mods.studio = function (el) {
		var rooms = [].slice.call( el.querySelectorAll( '.dp-room' ) ), wait = 0;
		var open = function (r) {
			rooms.forEach(
				function (x) {
					x.classList.toggle( 'is-on', x === r );
					x.querySelector( 'button' ).setAttribute( 'aria-expanded', x === r ? 'true' : 'false' );
					x.querySelector( '.dp-room__body' ).inert = x !== r;
				}
			);
		};
		rooms.forEach(
			function (r) {
				r.querySelector( 'h3 button' ).addEventListener( 'click', function () { open( r ); } );
				r.addEventListener(
					'pointerenter',
					function (e) {
						if (e.pointerType === 'mouse' && window.innerWidth > 1100) {
							clearTimeout( wait ); wait = setTimeout( function () { open( r ); }, 140 ); }
					}
				);
				r.addEventListener( 'pointerleave', function () { clearTimeout( wait ); } );
			}
		);
		open( rooms[0] );
	};

	// Applying: the picked committee becomes the first line of the message.
	mods.join = function (el) {
		var msg = el.querySelector( 'textarea' );
		if (el.querySelector( '.yf-ok, .yf-err' )) {
			el.scrollIntoView(); }
		if ( ! msg) {
			return; }
		el.addEventListener(
			'click',
			function (e) {
				var b = e.target.closest( '[data-committee]' );
				if ( ! b) {
					return; }
				el.querySelectorAll( '[data-committee]' ).forEach( function (x) { x.setAttribute( 'aria-pressed', x === b ? 'true' : 'false' ); } );
				msg.value = 'اللجنة: ' + b.dataset.committee + '\n' + msg.value.replace( /^اللجنة: .*\n?/, '' );
			}
		);
	};

	// Page sections: the link of the section on screen is marked.
	mods.spy = function (el) {
		var links = [].slice.call( el.querySelectorAll( 'a' ) );
		var io = new IntersectionObserver(
			function (en) {
				en.forEach(
					function (x) {
						if ( ! x.isIntersecting) {
							return; }
						links.forEach(
							function (a) {
								var on = a.hash === '#' + x.target.id;
								if (on) {
									a.setAttribute( 'aria-current', 'true' );
									a.closest( 'ul' ).scrollTo( { left: a.offsetLeft - (el.clientWidth - a.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' } );
								} else {
									a.removeAttribute( 'aria-current' ); }
							}
						);
					}
				);
			},
			{ rootMargin: '-35% 0px -60% 0px' }
		);
		links.forEach( function (a) { var t = document.querySelector( a.hash ); if (t) { io.observe( t ); } } );
	};

	// Services guide: answers from the institution's own FAQ, suggests a service, opens its form here.
	mods.guide = function (el) {
		var data = json( el, '.ys-guide__data' ) || { faqs: [], services: {}, topics: {} };
		var log = el.querySelector( '.ys-guide__log' ), chips = el.querySelector( '.ys-guide__chips' ), form = el.querySelector( '.ys-guide__say' ), input = form.querySelector( 'input' );
		var ask = (document.querySelector( '[data-ask]' ) || {}).dataset;
		ask = ask ? ask.ask : '';
		var down = function () { log.scrollTop = log.scrollHeight; };
		var add = function (html, cls) {
			var p = document.createElement( 'div' ); p.className = cls || 'ys-msg'; p.innerHTML = html; log.appendChild( p ); down(); return p; };
		var typing = function (cb) {
			var t = add( '<i></i><i></i><i></i>', 'ys-msg ys-msg--typing' );
			setTimeout( function () { t.remove(); cb(); }, reduce ? 0 : 650 );
		};
		var norm = function (s) {
			return (s || '').replace( /[\u064B-\u0652]/g, '' ).replace( /[أإآ]/g, 'ا' ).replace( /ة/g, 'ه' ).replace( /ى/g, 'ي' ).toLowerCase(); };
		var score = function (q, f) {
			var hay = norm( f.q + ' ' + f.keys + ' ' + f.a ), keys = norm( f.keys ).split( ',' ), s = 0;
			norm( q ).split( /\s+/ ).forEach(
				function (w) {
					if (w.length < 3) {
						return; }
					var root = w.replace( /^(وال|بال|كال|فال|ال|و)/, '' );
					if (keys.some( function (k) { return k && (k.indexOf( root ) > -1 || root.indexOf( k.trim() ) > -1); } )) {
						s += 3; } else if (hay.indexOf( root ) > -1) {
						s += 1; }
				}
			);
			return s;
		};
		var serviceCard = function (slug) {
			var s = data.services[slug];
			if ( ! s) {
				return; }
			add( '<b>الخدمة المناسبة</b><strong>' + esc( s.title ) + '</strong>' + (s.needs ? '<p>تحتاج: ' + esc( s.needs ) + '</p>' : '<p>' + esc( s.text ) + '</p>') + '<p class="ys-office__acts"><button type="button" class="ys-chipbtn ys-chipbtn--gold" data-fill="' + esc( slug ) + '">املأ الطلب هنا</button><a class="ys-chipbtn" href="' + esc( s.url ) + '">تفاصيل الخدمة</a></p>', 'ys-card' );
		};
		var answer = function (f) {
			typing(
				function () {
					add( esc( f.a ) );
					if (f.service) {
						serviceCard( f.service ); }
				}
			);
		};
		var fill = function (slug) {
			var tpl = document.getElementById( 'yb-t-request' );
			if ( ! tpl) {
				return; }
			add( 'املأ هذه الحقول، وسيصلك رقم تتبع فور الإرسال.' );
			var wrap = document.createElement( 'div' ); wrap.style.display = 'contents';
			wrap.appendChild( tpl.content.cloneNode( true ) );
			var f = wrap.querySelector( 'form' ), sel = f.querySelector( '[name="yf_service"]' ), lab = f.querySelector( '[data-msg-label]' );
			[].forEach.call( sel.options, function (o) { if (o.dataset.slug === slug) { sel.value = o.value; } } );
			var o = sel.options[sel.selectedIndex];
			if (o && o.dataset.label && lab) {
				lab.textContent = o.dataset.label; }
			var back = f.querySelector( '[name="yf_back"]' );
			if (back) {
				back.value = location.href.split( '#' )[0]; }
			f.addEventListener( 'submit', function () { f.querySelector( '.yb-send' ).textContent = 'جارٍ الإرسال…'; } );
			log.appendChild( wrap ); down();
			f.querySelector( '[name="yf_name"]' ).focus( { preventScroll: true } );
		};
		var topic = function (k) {
			add( esc( data.topics[k] || '' ), 'ys-msg ys-msg--me' );
			var list = data.faqs.filter( function (f) { return f.topic === k; } );
			typing(
				function () {
					if ( ! list.length) {
						add( 'لا أسئلة محفوظة في هذا الموضوع بعد. اكتب سؤالك وسأبحث لك.' ); return; }
					add( 'هذه أكثر الأسئلة في «' + esc( data.topics[k] ) + '». اختر واحداً:' );
					var box = add( list.map( function (f) { return '<button type="button" data-faq="' + data.faqs.indexOf( f ) + '">' + esc( f.q ) + '</button>'; } ).join( '' ), 'ys-guide__chips' );
					box.style.flexWrap = 'wrap'; box.style.padding = '0';
				}
			);
		};
		var free = function (q) {
			add( esc( q ), 'ys-msg ys-msg--me' );
			var best = data.faqs.map( function (f) { return { f: f, s: score( q, f ) }; } ).sort( function (a, b) { return b.s - a.s; } )[0];
			if (best && best.s >= 3) {
				answer( best.f ); return; }
			typing(
				function () {
					if ( ! ask) {
						add( 'لم أجد جواباً جاهزاً. اختر موضوعاً من الأزرار، أو اكتب حاجتك بكلمات أخرى.' ); return; }
					var t = add( 'أبحث في أرشيف المؤسسة…' );
					fetch( ask + (ask.indexOf( '?' ) > -1 ? '&' : '?') + 'q=' + encodeURIComponent( q ) ).then( function (r) { return r.json(); } ).then(
						function (rows) {
							if ( ! rows || ! rows.length) {
								t.innerHTML = 'لم أجد شيئاً بهذه الكلمات. يمكنك إرسال سؤالك إلى اللجنة المختصة:'; serviceCard( 'ask' ); return; }
							t.innerHTML = 'وجدت هذا في أرشيف المؤسسة:';
							rows.slice( 0, 3 ).forEach( function (r) { add( '<b>' + esc( r.type ) + '</b><strong>' + esc( r.title ) + '</strong><p>' + esc( r.text ) + '</p><p class="ys-office__acts"><a class="ys-chipbtn" href="' + esc( r.url ) + '">افتح المصدر</a></p>', 'ys-card' ); } );
						}
					).catch( function () { t.innerHTML = 'تعذّر البحث الآن. حاول بعد قليل.'; } );
				}
			);
		};
		el.addEventListener(
			'click',
			function (e) {
				var t = e.target.closest( '[data-topic]' ), f = e.target.closest( '[data-faq]' ), s = e.target.closest( '[data-fill]' );
				if (t) {
					topic( t.dataset.topic ); }
				if (f) {
					var item = data.faqs[Number( f.dataset.faq )]; add( esc( item.q ), 'ys-msg ys-msg--me' ); answer( item ); }
				if (s) {
					s.disabled = true; fill( s.dataset.fill ); }
			}
		);
		form.addEventListener(
			'submit',
			function (e) {
				e.preventDefault();
				var q = input.value.trim();
				if (q.length < 2) {
					return; }
				input.value = ''; free( q );
			}
		);
	};

	// Services index: hovering or focusing a row swaps the preview.
	mods.index = function (el) {
		var rows = el.querySelectorAll( '.ys-index__list li' ), figs = el.querySelectorAll( '.ys-index__view figure' );
		var on = function (i) {
			rows.forEach( function (r) { r.classList.toggle( 'is-on', r.dataset.i === i ); } );
			figs.forEach( function (f) { f.classList.toggle( 'is-on', f.dataset.i === i ); } );
		};
		rows.forEach(
			function (r) {
				r.addEventListener( 'pointerenter', function () { on( r.dataset.i ); } );
				r.addEventListener( 'focusin', function () { on( r.dataset.i ); } );
			}
		);
	};

	// Request states light up one after another, then loop.
	mods.track = function (el) {
		var st = el.querySelectorAll( '.ys-states li' );
		if ( ! st.length) {
			return; }
		if (reduce) {
			st.forEach( function (s) { s.classList.add( 'is-lit' ); } ); return; }
		once(
			el,
			function () {
				var k = 0;
				setInterval(
					function () {
						st.forEach( function (s, i) { s.classList.toggle( 'is-lit', i <= k ); } );
						k = (k + 1) % (st.length + 2);
					},
					900
				);
			}
		);
	};

	// FAQ: filter as you type, mark matched words.
	mods.faq = function (el) {
		var input = el.querySelector( '.ys-faq__search input' ), items = [].slice.call( el.querySelectorAll( '.ys-faq__list details' ) ), count = el.querySelector( '.ys-faq__count' );
		if ( ! input) {
			return; }
		items.forEach( function (d) { d.dataset.q = d.querySelector( '.ys-faq__q' ).textContent; d.dataset.a = d.querySelector( '.ys-faq__a' ).textContent; } );
		var list = el.querySelector( '.ys-faq__list' ), all = el.querySelector( '.ys-faq__all' );
		if (all) {
			all.addEventListener( 'click', function () { list.classList.add( 'is-all' ); all.remove(); } ); }
		var norm = function (s) { return (s || '').replace( /[أإآ]/g, 'ا' ).replace( /ة/g, 'ه' ).replace( /ى/g, 'ي' ); };
		var mark = function (text, words) {
			var out = esc( text );
			words.forEach( function (w) { if (w.length > 1) { out = out.replace( new RegExp( '(' + w.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' ) + ')', 'g' ), '<mark>$1</mark>' ); } } );
			return out;
		};
		input.addEventListener(
			'input',
			function () {
				var words = input.value.trim().split( /\s+/ ).filter( Boolean ), shown = 0;
				list.classList.toggle( 'is-all', words.length > 0 || ! all || ! all.isConnected );
				items.forEach(
					function (d) {
						var hay = norm( d.dataset.q + ' ' + d.dataset.a + ' ' + d.dataset.keys );
						var ok = words.every( function (w) { return hay.indexOf( norm( w ) ) > -1; } );
						d.classList.toggle( 'is-hidden', ! ok );
						if (ok) {
							shown++; }
						d.querySelector( '.ys-faq__q' ).innerHTML = mark( d.dataset.q, words );
						d.querySelector( '.ys-faq__a' ).innerHTML = mark( d.dataset.a, words );
						d.open = ok && words.length > 0 && shown <= 2;
					}
				);
				count.textContent = words.length ? (shown ? fmt.format( shown ) + ' من ' + fmt.format( items.length ) + ' سؤالاً' : 'لا سؤال بهذه الكلمات، اسأل المساعد.') : '';
			}
		);
	};

	// Countdowns and «أضف إلى تقويمي» (.ics built here, nothing sent anywhere).
	mods.events = function (el) {
		var items = el.querySelectorAll( '[data-start]' );
		var pad = function (n) { return (n < 10 ? '0' : '') + n; };
		var utc = function (d) { return d.getUTCFullYear() + pad( d.getUTCMonth() + 1 ) + pad( d.getUTCDate() ) + 'T' + pad( d.getUTCHours() ) + pad( d.getUTCMinutes() ) + '00Z'; };
		var tick = function () {
			var now = Date.now();
			items.forEach(
				function (li) {
					var left = Math.max( 0, new Date( li.dataset.start ).getTime() - now );
					var v = { d: Math.floor( left / 864e5 ), h: Math.floor( left / 36e5 ) % 24, m: Math.floor( left / 6e4 ) % 60, s: Math.floor( left / 1e3 ) % 60 };
					li.querySelectorAll( '[data-u]' ).forEach(
						function (b) {
							var t = fmt.format( v[b.dataset.u] );
							if (b.textContent !== t) {
								b.textContent = t; if ( ! reduce) {
									b.classList.remove( 'is-tick' ); void b.offsetWidth; b.classList.add( 'is-tick' ); } }
						}
					);
				}
			);
		};
		if (items.length) {
			tick(); setInterval( tick, 1000 ); }
		el.addEventListener(
			'click',
			function (e) {
				var b = e.target.closest( '[data-ics]' );
				if ( ! b) {
					return; }
				var li = b.closest( '[data-start]' ), start = new Date( li.dataset.start ), end = new Date( start.getTime() + 2 * 36e5 );
				var clean = function (s) { return String( s || '' ).replace( /[\\,;]/g, ' ' ).replace( /\n/g, ' ' ); };
				var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Yafgahoun//AR', 'BEGIN:VEVENT', 'UID:' + start.getTime() + '@yafgahoun', 'DTSTAMP:' + utc( new Date() ), 'DTSTART:' + utc( start ), 'DTEND:' + utc( end ), 'SUMMARY:' + clean( li.dataset.title ), 'LOCATION:' + clean( li.dataset.place ), 'URL:' + li.dataset.url, 'END:VEVENT', 'END:VCALENDAR'].join( '\r\n' );
				var a = document.createElement( 'a' );
				a.href = URL.createObjectURL( new Blob( [ics], { type: 'text/calendar' } ) );
				a.download = 'yafgahoun-event.ics';
				document.body.appendChild( a ); a.click(); a.remove();
				setTimeout( function () { URL.revokeObjectURL( a.href ); }, 2000 );
			}
		);
	};

	// Tiles lean toward the pointer and catch a light.
	mods.magnet = function (el) {
		if (reduce || ! window.matchMedia( '(hover: hover)' ).matches) {
			return; }
		el.querySelectorAll( 'li' ).forEach(
			function (li) {
				li.addEventListener(
					'pointermove',
					function (e) {
						var r = li.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
						li.style.setProperty( '--rx', ((0.5 - y) * 8).toFixed( 2 ) + 'deg' );
						li.style.setProperty( '--ry', ((x - 0.5) * 8).toFixed( 2 ) + 'deg' );
						li.style.setProperty( '--mx', (x * 100).toFixed( 1 ) + '%' );
						li.style.setProperty( '--my', (y * 100).toFixed( 1 ) + '%' );
					}
				);
				li.addEventListener( 'pointerleave', function () { li.style.setProperty( '--rx', '0deg' ); li.style.setProperty( '--ry', '0deg' ); } );
			}
		);
	};

	// Contact wizard: one step at a time, checked before moving on, reviewed before sending.
	mods.steps = function (el) {
		var f = el.querySelector( '.ys-wizard' );
		if ( ! f) {
			return; }
		var steps = f.querySelectorAll( '.ys-step' ), map = el.querySelectorAll( '.ys-cform__map li' ), bar = f.querySelector( '.ys-wizard__progress' );
		var back = f.querySelector( '[data-back]' ), next = f.querySelector( '[data-next]' ), send = f.querySelector( '[type="submit"]' ), err = f.querySelector( '.ys-wizard__err' ), cur = 0;
		var go = function (i) {
			cur = i;
			steps.forEach( function (s, k) { s.hidden = k !== i; } );
			map.forEach( function (m, k) { m.classList.toggle( 'is-on', k === i ); m.classList.toggle( 'is-done', k < i ); } );
			bar.style.setProperty( '--p', ((i + 1) / steps.length).toFixed( 3 ) );
			back.hidden = i === 0; next.hidden = i === steps.length - 1; send.hidden = i !== steps.length - 1; err.hidden = true;
			if (i === steps.length - 1) {
				var svc = f.querySelector( '[name="yf_service"]:checked' );
				f.querySelector( '.ys-review' ).innerHTML = '<span>الموضوع: <strong>' + esc( svc ? svc.dataset.title : '' ) + '</strong></span><span>الاسم: <strong>' + esc( f.yf_name.value ) + '</strong> · ' + esc( f.yf_gov.value ) + '</span><span dir="auto">للتواصل: <strong>' + esc( f.yf_contact.value ) + '</strong></span>';
			}
			var first = steps[i].querySelector( 'input:not([type="radio"]), textarea' );
			if (first && i) {
				first.focus( { preventScroll: true } ); }
		};
		var valid = function () {
			var ok = true;
			steps[cur].querySelectorAll( 'input, textarea, select' ).forEach( function (x) { if ( ! x.checkValidity()) { ok = false; } } );
			err.hidden = ok;
			return ok;
		};
		next.addEventListener( 'click', function () { if (valid()) { go( cur + 1 ); } } );
		back.addEventListener( 'click', function () { go( cur - 1 ); } );
		f.addEventListener(
			'submit',
			function (e) {
				if ( ! valid()) {
					e.preventDefault(); return; }
				send.textContent = 'جارٍ الإرسال…'; send.disabled = true;
			}
		);
		f.addEventListener( 'keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && cur < steps.length - 1) { e.preventDefault(); next.click(); } } );
		go( 0 );
	};

	// Copy a phone number with a short confirmation.
	document.addEventListener(
		'click',
		function (e) {
			var b = e.target.closest( '[data-copy]' );
			if ( ! b || ! navigator.clipboard) {
				return; }
			navigator.clipboard.writeText( b.dataset.copy ).then(
				function () {
					var t = b.innerHTML; b.textContent = 'نُسخ ✓'; setTimeout( function () { b.innerHTML = t; }, 1400 ); }
			);
		}
	);

	function init(root) {
		root = root || document;
		[].forEach.call(
			root.querySelectorAll( '[data-yx]' ),
			function (el) {
				if (el.dataset.yxReady || ! mods[el.dataset.yx] || el.closest( '[hidden]' )) {
					return; }
				el.dataset.yxReady = '1';
				mods[el.dataset.yx]( el );
			}
		);
		[].forEach.call(
			root.querySelectorAll( '.ys-sec, .ys-net' ),
			function (el) {
				if (el.dataset.yxSeen) {
					return; }
				el.dataset.yxSeen = '1';
				once( el, function () { el.classList.add( 'is-in' ); }, '0px 0px -15% 0px' );
			}
		);
	}

	window.yxSections = { init: init };
	if (document.readyState === 'loading') {
		document.addEventListener( 'DOMContentLoaded', function () { init(); } ); } else {
		init(); }

	// Elementor editor: run again whenever a Yafgahoun widget is drawn.
	window.addEventListener(
		'elementor/frontend/init',
		function () {
			if (window.elementorFrontend && window.elementorFrontend.hooks) {
				window.elementorFrontend.hooks.addAction( 'frontend/element_ready/global', function ($el) { init( $el[0] ); } );
			}
		}
	);
}());
