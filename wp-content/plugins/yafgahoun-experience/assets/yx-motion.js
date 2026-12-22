/* Yafgahoun homepage behaviour and motion.
   Part 1 works with no motion at all (offices, reading in place, discover, dialogue).
   Part 2 is the GSAP system: one entry per section, chosen by data-motion, so text or cards can change freely.
   gsap.matchMedia() reverts every tween and ScrollTrigger when the screen size or the reduced-motion setting changes. */
( function () {
	'use strict';

	var main = document.querySelector( '.yh' );
	if ( ! main ) { return; }
	var g      = window.gsap, ST = window.ScrollTrigger, Flip = window.Flip;
	var still  = matchMedia( '(prefers-reduced-motion: reduce)' );
	var moving = function () { return g && ! still.matches; };
	var $      = function ( s, r ) { return ( r || main ).querySelector( s ); };
	var $$     = function ( s, r ) { return Array.prototype.slice.call( ( r || main ).querySelectorAll( s ) ); };
	var api    = window.yxOverlay;

	function el( tag, cls, text ) {
		var n = document.createElement( tag );
		if ( cls ) { n.className = cls; }
		if ( text ) { n.textContent = text; }
		return n;
	}

	/* ================= Part 1: behaviour ================= */

	/* Nearest office: the card for the chosen governorate, with «open now» in Baghdad time. The choice is remembered. */
	var reach = $( '[data-offices]' );
	if ( reach ) {
		var offices = JSON.parse( reach.dataset.offices ), sel = $( '[data-gov]', reach ), card = $( '[data-office]', reach );
		var isOpen  = function ( o ) {
			if ( ! o.open || ! o.close || ! o.days ) { return null; }
			var now  = new Date( new Date().toLocaleString( 'en-US', { timeZone: 'Asia/Baghdad' } ) );
			var hm   = ( '0' + now.getHours() ).slice( -2 ) + ':' + ( '0' + now.getMinutes() ).slice( -2 );
			return o.days.split( ',' ).indexOf( String( now.getDay() ) ) > -1 && hm >= o.open && hm < o.close;
		};
		var show = function () {
			var o = offices[ sel.value ], acts = el( 'div', 'y7-reach__acts' ), open = isOpen( o );
			card.textContent = '';
			card.append( el( 'strong', '', o.name ), el( 'span', '', o.address || o.gov ) );
			if ( null !== open ) {
				card.append( el( 'span', open ? 'is-open' : 'is-closed', ( open ? 'مفتوح الآن' : 'مغلق الآن' ) + '، الدوام ' + o.open + ' إلى ' + o.close ) );
			}
			[ [ o.phone, 'tel:' + o.phone, 'اتصل' ], [ o.whatsapp, 'https://wa.me/' + o.whatsapp, 'واتساب' ], [ o.email, 'mailto:' + o.email, 'راسل' ] ].forEach( function ( c ) {
				if ( ! c[0] ) { return; }
				var a  = el( 'a', 'y7-chipbtn', c[2] );
				a.href = c[1];
				acts.appendChild( a );
			} );
			card.append( acts.children.length ? acts : el( 'small', '', 'لم تُنشر أرقام هذه الممثلية بعد. اسأل الفريق المسؤول من الزر المجاور.' ) );
		};
		try {
			var saved = offices.findIndex( function ( o ) { return o.gov === localStorage.getItem( 'yx_gov' ); } );
			if ( saved > -1 ) { sel.value = saved; }
		} catch ( e ) {} // Private mode: no memory, still works.
		sel.addEventListener( 'change', function () {
			try { localStorage.setItem( 'yx_gov', offices[ sel.value ].gov ); } catch ( e ) {}
			show();
			if ( moving() ) { g.from( card.children, { x: 18, autoAlpha: 0, duration: 0.35, stagger: 0.05, ease: 'power3.out', clearProps: 'all' } ); }
		} );
		show();
	}

	/* The field workspace: four tabs, one panel. The gold plate slides under the chosen verb. */
	var work = $( '[data-work]' );
	if ( work ) {
		var tabs = $$( '[role="tab"]', work ), list = $( '[role="tablist"]', work );
		var turnTo = function ( t, focus ) {
			tabs.forEach( function ( x ) {
				var on = x === t;
				x.setAttribute( 'aria-selected', on );
				x.tabIndex = on ? 0 : -1;
				document.getElementById( x.getAttribute( 'aria-controls' ) ).hidden = ! on;
			} );
			ink();
			if ( focus ) { t.focus(); }
		};
		var ink = function () {
			var t = $( '[aria-selected="true"]', list ), st = list.style;
			st.setProperty( '--ink-y', t.offsetTop + 'px' );
			st.setProperty( '--ink-h', t.offsetHeight + 'px' );
			st.setProperty( '--ink-w', t.offsetWidth + 'px' );
			st.setProperty( '--ink-x', matchMedia( '(max-width: 1100px)' ).matches ? t.offsetLeft + 'px' : '0px' );
		};
		tabs.forEach( function ( t, i ) {
			t.addEventListener( 'click', function () { work.classList.add( 'is-live' ); turnTo( t ); } );
			t.addEventListener( 'keydown', function ( e ) {
				var d = { ArrowDown: 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[ e.key ];
				if ( d ) { e.preventDefault(); turnTo( tabs[ ( i + d + tabs.length ) % tabs.length ], true ); }
			} );
		} );
		turnTo( tabs[ 0 ] );
		new ResizeObserver( ink ).observe( list );
	}

	/* Read a post in place: the card opens and its neighbours glide to their new places. */
	$$( '[data-more]' ).forEach( function ( b ) {
		var art = b.closest( '[data-expand]' ), text = $( '.y7-card__text', art );
		if ( text.scrollHeight <= text.clientHeight + 2 && text.clientHeight ) { b.hidden = true; }
		b.addEventListener( 'click', function () {
			var state = moving() && Flip ? Flip.getState( '.y7-posts__flow > .y7-card' ) : null;
			var open  = art.classList.toggle( 'is-open' );
			b.setAttribute( 'aria-expanded', open );
			b.textContent = open ? 'اطوِ النص' : 'اقرأ هنا';
			if ( state ) {
				Flip.from( state, { duration: 0.5, ease: 'expo.out', onComplete: refresh } );
			} else { refresh(); }
		} );
	} );

	/* Discover: an interest brings a mixed set from the archive. Answers are kept, so going back is instant. */
	var disc = $( '[data-discover]' );
	if ( disc && api ) {
		var grid = $( '[data-results]', disc ), topics = $$( '[data-topic]', disc ), kept = {}, turn = 0;
		var paint = function ( rows ) {
			grid.textContent = '';
			grid.setAttribute( 'aria-busy', 'false' );
			if ( ! rows.length ) { grid.append( el( 'li', 'y7-empty', 'لا مواد لهذا الاهتمام بعد. اختر غيره أو ابحث.' ) ); }
			// Whole rows only, photos first in turn with text, so the grid never ends on a gap.
			var cols = getComputedStyle( grid ).gridTemplateColumns.split( ' ' ).length;
			if ( cols > 1 && rows.length > cols ) { rows = rows.slice( 0, rows.length - rows.length % cols ); }
			grid.classList.toggle( 'is-few', rows.length < cols );
			rows.forEach( function ( r ) {
				var li = el( 'li', 'y7-hit' + ( r.img ? '' : ' y7-hit--text' ) ), a = el( 'a' ), b = el( 'span', 'y7-hit__b' ), top;
				a.href = r.url;
				if ( r.img ) {
					top         = el( 'img' );
					top.src     = r.img;
					top.alt     = '';
					top.loading = 'lazy';
					a.append( top );
				}
				b.append( el( 'em', '', r.type ), el( 'strong', '', r.title ) );
				if ( 'درس' !== r.type && r.text ) { b.append( el( 'span', '', r.text ) ); }
				b.append( el( 'i', '', { 'درس': 'شاهد الدرس', 'كتاب': 'افتح الكتاب', 'استفتاء': 'اقرأ الجواب' }[ r.type ] || 'اقرأ' ) );
				a.append( b );
				li.append( a );
				var s = el( 'button', 'yp7-mark' );
				s.type          = 'button';
				s.dataset.save  = r.url;
				s.dataset.title = r.title;
				s.dataset.kind  = r.type;
				s.innerHTML     = ( window.yxPlus || {} ).icon || '';
				li.append( s );
				grid.append( li );
			} );
			document.dispatchEvent( new Event( 'yx:cards' ) );
			if ( moving() ) {
				// Dealt like cards from the chosen topic: each lands with a slight turn, then settles.
				g.from( grid.children, { y: -46, rotation: function ( i ) { return i % 2 ? 3 : -3; }, autoAlpha: 0, duration: 0.55, stagger: 0.05, ease: 'back.out(1.4)', clearProps: 'all' } );
			}
			refresh();
		};
		var pick = function ( t ) {
			var mine = ++turn, q = t.dataset.topic;
			topics.forEach( function ( x ) { x.setAttribute( 'aria-pressed', x === t ); } );
			if ( kept[ q ] ) { paint( kept[ q ] ); return; }
			grid.setAttribute( 'aria-busy', 'true' );
			grid.textContent = '';
			for ( var w = 0; w < 4; w++ ) { grid.append( el( 'li', 'y7-hit--wait' ) ); }
			api.ask( q, '&mix=1' ).then( function ( rows ) {
				kept[ q ] = rows;
				if ( mine === turn ) { paint( rows ); }
			} ).catch( function () {
				if ( mine !== turn ) { return; }
				grid.textContent = '';
				grid.setAttribute( 'aria-busy', 'false' );
				grid.append( el( 'li', 'y7-empty', 'تعذّر التحميل. تحقّق من الاتصال واختر الاهتمام مرة أخرى.' ) );
			} );
		};
		topics.forEach( function ( t ) { t.addEventListener( 'click', function () { pick( t ); } ); } );
		// Nothing is fetched until the visitor is near the section.
		new IntersectionObserver( function ( en, ob ) {
			if ( en[0].isIntersecting ) { ob.disconnect(); pick( topics[0] ); }
		}, { rootMargin: '600px' } ).observe( disc );
	}

	/* ---------- The dialogue scene ---------- */
	var sc = $( '[data-scene]' );
	if ( sc ) {
		var pairs = JSON.parse( sc.dataset.pairs ), at = 0, tl = null, busy = 0;
		var part  = function ( n ) { return $( '.' + n, sc ); };
		var bubA  = $( '.y7-bub--a', sc ), bubB = $( '.y7-bub--b', sc ), src = $( '[data-act="source"]', sc ), near = $( '[data-near]', sc );
		var fill  = function () {
			var p = pairs[ at ];
			$( '[data-q]', sc ).textContent       = p.q;
			$( '[data-a]', sc ).textContent       = p.a;
			$( '[data-chapter]', sc ).textContent = p.chapter ? '، في ' + p.chapter : '';
			src.href     = p.url;
			near.hidden  = true;
			near.textContent = '';
		};
		var eyes = function ( who, x, y ) { return g.to( '.sc-' + who + '-eyes', { x: x, y: y, duration: 0.22, ease: 'power2.out' } ); };
		var play = function ( build ) {
			if ( tl ) { tl.progress( 1 ).kill(); }
			tl = g.timeline( { defaults: { ease: 'power3.out' } } );
			build( tl );
			return tl;
		};
		// The asker looks up to think, turns and raises a hand; the question lands; the other looks at it, lifts the book, answers.
		var act = function ( t ) {
			t.set( [ bubA, bubB ], { autoAlpha: 0 } )
				.add( eyes( 'a', -6, -5 ) )
				.to( '.sc-a-head', { rotation: -7, duration: 0.35, ease: 'power2.inOut' }, '<' )
				.to( '.sc-a-head', { rotation: 5, duration: 0.4, ease: 'back.out(2)' }, '+=0.25' )
				.add( eyes( 'a', 4, 0 ), '<' )
				.to( '.sc-a-hand', { rotation: -16, duration: 0.45, ease: 'back.out(2.2)' }, '<0.08' )
				.fromTo( bubA, { autoAlpha: 0, scale: 0.86, y: -10 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.45, ease: 'back.out(1.6)' }, '<0.1' )
				.add( eyes( 'b', -4, 0 ), '<' )
				.to( '.sc-b-head', { rotation: -6, duration: 0.4, ease: 'power2.inOut' }, '<' )
				.to( '.sc-a-hand', { rotation: 0, duration: 0.5, ease: 'power2.inOut' }, '+=0.35' )
				.add( eyes( 'b', -2, 5 ), '<' )
				.to( '.sc-b-book', { y: -9, rotation: -5, duration: 0.45, ease: 'back.out(1.8)' }, '<' )
				.to( '.sc-b-head', { rotation: 3, duration: 0.45, ease: 'back.out(2)' }, '+=0.3' )
				.add( eyes( 'b', -4, 0 ), '<' )
				.fromTo( bubB, { autoAlpha: 0, scale: 0.86, y: -10 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.45, ease: 'back.out(1.6)' }, '<0.05' )
				.to( '.sc-b-book', { y: 0, rotation: 0, duration: 0.6, ease: 'power2.inOut' }, '<' )
				.to( '.sc-a-head', { rotation: 0, y: 3, duration: 0.22, ease: 'power2.inOut' }, '+=0.1' )
				.to( '.sc-a-head', { y: 0, duration: 0.3 } )
				.to( '.sc-b-head', { rotation: 0, duration: 0.4 }, '<' );
		};
		sc.addEventListener( 'click', function ( e ) {
			var b = e.target.closest( '[data-act]' );
			if ( ! b ) { return; }
			var what = b.dataset.act, p = pairs[ at ];
			if ( 'next' === what ) {
				busy++;
				var change = function () { at = ( at + 1 ) % pairs.length; fill(); };
				if ( ! moving() ) { change(); return; }
				// The old words leave the way they came, then the scene starts again.
				play( function ( t ) {
					t.to( [ bubB, bubA ], { autoAlpha: 0, y: -12, duration: 0.2, stagger: 0.05, ease: 'power2.in' } ).add( change );
					act( t );
				} );
			} else if ( 'source' === what ) {
				if ( e.ctrlKey || e.metaKey || e.shiftKey || ! api ) { return; }
				e.preventDefault();
				if ( moving() ) {
					// He offers the book itself.
					play( function ( t ) {
						t.set( [ bubA, bubB ], { autoAlpha: 1, scale: 1, y: 0 } )
							.add( eyes( 'b', -2, 5 ) )
							.to( '.sc-b-book', { y: 3, duration: 0.12, ease: 'power2.in' }, '<' )
							.to( '.sc-b-book', { x: -34, y: -18, rotation: -10, duration: 0.45, ease: 'back.out(1.7)' } )
							.fromTo( '.sc-spark', { autoAlpha: 0, scale: 0.4, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' }, '<0.1' )
							.add( eyes( 'a', 5, 3 ), '<' )
							.to( '.sc-spark', { autoAlpha: 0, duration: 0.3 }, '+=0.4' )
							.to( '.sc-b-book', { x: 0, y: 0, rotation: 0, duration: 0.6, ease: 'power2.inOut' }, '<' );
					} );
				}
				api.open( 'preview', { kind: p.chapter || 'سؤال وجواب', title: p.q, text: p.a, url: p.url }, bubB );
			} else if ( 'near' === what && api ) {
				var mine = ++busy;
				near.hidden      = false;
				near.textContent = 'يقلّب الأرشيف…';
				if ( moving() ) {
					play( function ( t ) {
						t.set( [ bubA, bubB ], { autoAlpha: 1, scale: 1, y: 0 } )
							.add( eyes( 'b', -2, 5 ) )
							.to( '.sc-b-head', { rotation: -8, duration: 0.3, ease: 'power2.inOut' }, '<' )
							.to( '.sc-book--r', { scaleX: 0.1, transformOrigin: '0% 50%', duration: 0.18, ease: 'power2.in', repeat: 3, yoyo: true }, '<' )
							.to( '.sc-b-head', { rotation: 0, duration: 0.4, ease: 'back.out(2)' } )
							.add( eyes( 'b', -4, 0 ), '<' );
					} );
				}
				api.ask( p.q.split( /\s+/ ).slice( 0, 8 ).join( ' ' ), '&type=yf_fatwa' ).then( function ( rows ) {
					if ( mine !== busy ) { return; }
					rows = rows.filter( function ( r ) { return r.url !== p.url; } ).slice( 0, 3 );
					near.textContent = rows.length ? '' : 'لا مسائل قريبة في الأرشيف.';
					rows.forEach( function ( r ) {
						var a  = el( 'a', '', r.title );
						a.href = r.url;
						near.append( a );
					} );
					if ( moving() ) { g.from( near.children, { x: 24, autoAlpha: 0, duration: 0.35, stagger: 0.07, ease: 'power3.out', clearProps: 'all' } ); }
					refresh();
				} ).catch( function () { if ( mine === busy ) { near.textContent = 'تعذّر البحث الآن. أعد المحاولة.'; } } );
			} else if ( 'mine' === what && moving() ) {
				// Both turn to the visitor; the asker gives up the floor.
				play( function ( t ) {
					t.set( [ bubA, bubB ], { autoAlpha: 1, scale: 1, y: 0 } )
						.add( eyes( 'a', -8, 4 ) ).add( eyes( 'b', 9, 4 ), '<' )
						.to( '.sc-a-hand', { rotation: 38, duration: 0.45, ease: 'back.out(1.8)' }, '<' )
						.to( [ '.sc-a-head', '.sc-b-head' ], { y: 4, duration: 0.2, stagger: 0.08, ease: 'power2.inOut' }, '<' )
						.to( [ '.sc-a-head', '.sc-b-head' ], { y: 0, duration: 0.35, stagger: 0.08 } )
						.to( '.sc-a-hand', { rotation: 0, duration: 0.6, ease: 'power2.inOut' }, '+=0.8' );
				} );
			}
		} );
		sc.yxPlay = function () { play( act ); };
	}

	/* ================= Part 2: motion ================= */
	var tall = 0, wait = 0;
	function refresh() {
		if ( ST ) { ST.refresh(); tall = main.offsetHeight; }
	}
	if ( ! g || ! ST ) { return; }
	g.registerPlugin.apply( g, [ ST, Flip, window.SplitText ].filter( Boolean ) );
	document.documentElement.classList.add( 'y7-gsap' );

	/* Arabic is split into words and lines only: splitting letters would break the joined script. */
	function title( h, vars ) {
		return window.SplitText.create( h, {
			type: 'lines,words', mask: 'lines', autoSplit: true, aria: 'none', linesClass: 'y7-line',
			onSplit: function ( s ) {
				return g.from( s.words, Object.assign( { duration: 0.9, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: h, start: 'top 85%', once: true } }, vars ) );
			}
		} );
	}
	function scrub( t, start, end ) {
		return { trigger: t, start: start || 'top bottom', end: end || 'bottom top', scrub: 0.6 };
	}
	function once( t, start ) {
		return { trigger: t, start: start || 'top 78%', once: true };
	}

	var sections = {
		// The map and the text part ways as the visitor leaves the hero; the story rings wake up one by one.
		social: function ( s, c ) {
			g.from( $$( '.yh-now__row > li', s ), { x: function ( i ) { return -36 - i * 22; }, duration: 0.9, ease: 'expo.out', clearProps: 'transform' } );
			if ( c.wide ) {
				g.to( $( '.yh-hero__map', s ), { yPercent: 8, ease: 'none', scrollTrigger: scrub( s, 'top top', 'bottom top' ) } );
				g.to( $( '.yh-hero__inner', s ), { yPercent: -10, ease: 'none', scrollTrigger: scrub( s, 'top top', 'bottom top' ) } );
			}
		},
		talk: function ( s ) {
			title( $( 'h2', s ), { yPercent: 110 } );
			if ( sc ) { ST.create( { trigger: sc, start: 'top 72%', once: true, onEnter: sc.yxPlay } ); }
		},
		// Three columns at three depths.
		posts: function ( s, c ) {
			if ( ! c.wide ) { return; }
			$$( '.y7-card', s ).forEach( function ( n, i ) {
				g.fromTo( n, { y: [ 0, 46, 90 ][ i % 3 ] }, { y: 0, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'top 15%', scrub: 0.6 } } );
			} );
		},
		// The screen opens like a cinema curtain.
		watch: function ( s ) {
			var p = $( '.yh-player__poster', s );
			if ( p ) { g.fromTo( p, { clipPath: 'inset(24% 12% 24% 12% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 22px)', ease: 'none', clearProps: 'clipPath', scrollTrigger: { trigger: p, start: 'top 92%', end: 'top 35%', scrub: 0.5 } } ); }
		},
		// The waveform rises from its middle outward.
		listen: function ( s ) {
			var w = $( '[data-wave]', s );
			if ( w && w.children.length ) { g.from( w.children, { scaleY: 0.05, transformOrigin: '50% 50%', duration: 0.7, ease: 'elastic.out(1, .6)', stagger: { each: 0.012, from: 'center' }, clearProps: 'transform', scrollTrigger: once( w, 'top 85%' ) } ); }
		},
		// Branches slide past each other sideways, tied to the scroll.
		tree: function ( s, c ) {
			if ( c.wide ) { g.from( $$( '.yh-branch', s ), { x: function ( i ) { return -40 * ( i + 1 ); }, ease: 'none', scrollTrigger: { trigger: s, start: 'top 95%', end: 'top 30%', scrub: 0.6 } } ); }
		},
		// Books are pushed up from the shelf and lean back into place.
		lib: function ( s ) {
			g.from( $$( '#yh-pane-books .yh-cover', s ), { y: 70, rotation: function ( i ) { return i % 3 - 1.4; }, transformOrigin: '50% 100%', duration: 0.8, stagger: 0.06, ease: 'back.out(1.3)', clearProps: 'transform', scrollTrigger: once( $( '.yh-shelf', s ) ) } );
		},
		// The four verbs arrive in the order a visitor uses them.
		field: function ( s, c ) {
			title( $( 'h2', s ), { xPercent: 60, autoAlpha: 0 } );
			if ( c.wide ) { g.from( $$( '.y7-work__txt', s ), { x: 60, autoAlpha: 0, duration: 0.7, stagger: 0.1, ease: 'expo.out', clearProps: 'all', scrollTrigger: once( $( '.y7-work', s ) ) } ); }
		},
		// The two wings meet from both sides.
		marja: function ( s, c ) {
			if ( ! c.wide ) { return; }
			$$( '.dp-wing', s ).forEach( function ( n, i ) {
				g.from( n, { x: i ? -90 : 90, ease: 'none', scrollTrigger: { trigger: s, start: 'top 95%', end: 'top 30%', scrub: 0.6 } } );
			} );
		},
		// The emblem comes closer while the facts stay put.
		about: function ( s, c ) {
			if ( c.wide ) { g.fromTo( $( '.yh-org__stage', s ), { scale: 0.82, rotation: -8 }, { scale: 1, rotation: 0, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'center center', scrub: 0.8 } } ); }
		},
		discover: function ( s ) {
			g.from( $$( '.y7-topic', s ), { scale: 0.7, y: function ( i ) { return i % 2 ? 24 : -18; }, autoAlpha: 0, duration: 0.6, ease: 'back.out(1.8)', stagger: { each: 0.05, from: 'random' }, clearProps: 'all', scrollTrigger: once( s, 'top 70%' ) } );
		},
		// The name fills with gold as the page ends.
		closing: function ( s ) {
			title( $( 'h2', s ), { yPercent: 110, stagger: 0.1 } );
			g.fromTo( $( '.y7-close__fill', s ), { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: $( '.y7-close__word', s ), start: 'top 95%', end: 'bottom 85%', scrub: 0.8 } } );
			g.from( $$( '.y7-door', s ), { y: function ( i ) { return 70 + i * 26; }, duration: 0.9, ease: 'expo.out', clearProps: 'transform', scrollTrigger: once( $( '.y7-doors', s ), 'top 88%' ) } );
		}
	};

	function start() {
		g.matchMedia().add( { ok: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 961px)' }, function ( ctx ) {
			if ( ! ctx.conditions.ok ) { return; }
			var thread = $( '.yh-thread' );
			if ( thread && ctx.conditions.wide ) {
				g.fromTo( thread, { clipPath: 'inset(0% -20px 100% -20px)' }, { clipPath: 'inset(0% -20px 0% -20px)', ease: 'none', scrollTrigger: { trigger: main, start: 'top top', end: 'bottom bottom', scrub: 0.8 } } );
			}
			// In page order, so each trigger already counts the space a pinned scene adds above it.
			$$( '[data-motion]' ).forEach( function ( s ) {
				if ( sections[ s.dataset.motion ] ) { sections[ s.dataset.motion ]( s, ctx.conditions ); }
			} );
		}, main );
		tall = main.offsetHeight;
		// Late images, fonts or loaded cards change the height: measure once things settle.
		new ResizeObserver( function () {
			clearTimeout( wait );
			wait = setTimeout( function () {
				if ( Math.abs( main.offsetHeight - tall ) > 4 ) { refresh(); }
			}, 250 );
		} ).observe( main );
	}
	// Lines are measured with the real font, but a slow font never holds the page back.
	Promise.race( [ document.fonts.ready, new Promise( function ( r ) { setTimeout( r, 1500 ); } ) ] ).then( start );
}() );
