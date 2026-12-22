/* Yafgahoun overlay system: one <dialog> for every preview, drawer and search on the page.
   Any element with data-overlay="preview|media|discussion|search|info" opens it; data-card holds its JSON.
   The native modal dialog gives focus trapping, Escape and an inert page. One dialog means overlays never stack.
   With GSAP on the page a card grows into the panel and shrinks back; without it, or with reduced motion, CSS fades. */
( function () {
	'use strict';

	var cfg    = window.yxSeven || {};
	var reduce = matchMedia( '(prefers-reduced-motion: reduce)' );
	var phone  = matchMedia( '(max-width: 640px)' );
	var drafts = {}; // Unsent comments, by post id, kept when the drawer closes.
	var lastQ  = ''; // Last search, kept when the search closes.
	var dlg, panel, body, title, trigger, closing = false, seq = 0;

	function el( tag, cls, text ) {
		var n = document.createElement( tag );
		if ( cls ) { n.className = cls; }
		if ( text ) { n.textContent = text; }
		return n;
	}
	function link( cls, text, url ) {
		var a = el( 'a', cls, text );
		// Card data comes from the server, but only web addresses are ever followed.
		a.href = /^(https?:)?\/\//.test( url || '' ) || '/' === ( url || '' ).charAt( 0 ) ? url : '#';
		return a;
	}
	function img( src, alt ) {
		var i = el( 'img' );
		i.src = src;
		i.alt = alt || '';
		return i;
	}
	function acts() {
		var d = el( 'div', 'y7-ov__acts' );
		Array.prototype.slice.call( arguments ).forEach( function ( n ) { if ( n ) { d.appendChild( n ); } } );
		return d;
	}
	function add() {
		Array.prototype.slice.call( arguments ).forEach( function ( n ) { if ( n ) { body.appendChild( n ); } } );
	}

	function build() {
		dlg = el( 'dialog', 'y7-ov' );
		dlg.setAttribute( 'aria-labelledby', 'y7-ov-t' );
		panel   = el( 'div', 'y7-ov__panel' );
		var bar = el( 'div', 'y7-ov__bar' ), x = el( 'button', 'y7-ov__x' );
		title    = el( 'h2', 'y7-ov__title' );
		title.id = 'y7-ov-t';
		x.type   = 'button';
		x.setAttribute( 'aria-label', 'إغلاق' );
		x.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
		bar.append( el( 'span', 'y7-ov__grip' ), title, x );
		body = el( 'div', 'y7-ov__body' );
		panel.append( bar, body );
		dlg.appendChild( panel );
		document.body.appendChild( dlg );

		x.addEventListener( 'click', close );
		// In a filled search field Escape would only clear the text: here it always closes, and the text is kept.
		dlg.addEventListener( 'keydown', function ( e ) { if ( 'Escape' === e.key ) { e.preventDefault(); close(); } } );
		dlg.addEventListener( 'cancel', function ( e ) { e.preventDefault(); close(); } );
		dlg.addEventListener( 'click', function ( e ) { if ( e.target === dlg ) { close(); } } );
		dlg.addEventListener( 'close', reset );
		drag( bar );
	}

	/* Phones: the sheet follows the finger from its bar; a long or fast pull down closes it. */
	function drag( bar ) {
		var y0 = 0, t0 = 0, dy = 0, on = false;
		bar.style.touchAction = 'none';
		bar.addEventListener( 'pointerdown', function ( e ) {
			if ( ! phone.matches || e.target.closest( 'button' ) ) { return; }
			on = true; y0 = e.clientY; t0 = e.timeStamp; dy = 0;
			bar.setPointerCapture( e.pointerId );
		} );
		bar.addEventListener( 'pointermove', function ( e ) {
			if ( ! on ) { return; }
			dy = e.clientY - y0;
			panel.style.translate = '0 ' + ( dy > 0 ? dy : dy / 6 ) + 'px';
		} );
		function up( e ) {
			if ( ! on ) { return; }
			on = false;
			if ( 'pointerup' === e.type && ( dy > 120 || dy / Math.max( 1, e.timeStamp - t0 ) > 0.6 ) ) {
				close();
				return;
			}
			panel.style.transition = 'translate 240ms cubic-bezier(.32,.72,0,1)';
			panel.style.translate  = '0 0';
			setTimeout( function () { panel.style.transition = ''; }, 260 );
		}
		bar.addEventListener( 'pointerup', up );
		bar.addEventListener( 'pointercancel', up );
	}

	function motion() {
		return window.gsap && ! reduce.matches;
	}
	function reset() {
		if ( window.gsap ) { window.gsap.killTweensOf( [ panel, body ] ); window.gsap.set( [ panel, body ], { clearProps: 'all' } ); }
		panel.style.translate = '';
		body.onkeydown        = null;
		body.textContent      = ''; // Also stops any playing video.
		closing = false;
		seq++;
		document.documentElement.classList.remove( 'y7-lock' );
		if ( trigger && trigger.isConnected ) { trigger.focus( { preventScroll: true } ); }
	}

	/* The blank «skin» that carries the eye between the card and the panel. */
	function skin( from, to, bg0, bg1, done ) {
		var s = el( 'div', 'y7-skin' );
		dlg.appendChild( s );
		window.gsap.fromTo( s,
			{ x: from.left, y: from.top, width: from.width, height: from.height, borderRadius: 20, backgroundColor: bg0 },
			{ x: to.left, y: to.top, width: to.width, height: to.height, borderRadius: 28, backgroundColor: bg1, duration: 0.46, ease: 'expo.inOut', onComplete: function () { s.remove(); done(); } }
		);
	}
	function onScreen( r ) {
		return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
	}
	function colour( n ) {
		var c = getComputedStyle( n ).backgroundColor;
		return 'rgba(0, 0, 0, 0)' === c || 'transparent' === c ? '#d6b67a' : c;
	}

	function enter( shape ) {
		if ( ! motion() ) { return; }
		var g = window.gsap;
		if ( phone.matches ) {
			g.from( panel, { yPercent: 100, duration: 0.42, ease: 'expo.out' } );
		} else if ( 'drawer' === shape ) {
			// The drawer sits at the inline end: the left edge in Arabic.
			g.from( panel, { xPercent: 'rtl' === getComputedStyle( panel ).direction ? -100 : 100, duration: 0.45, ease: 'expo.out' } );
		} else if ( trigger && 'search' !== shape && onScreen( trigger.getBoundingClientRect() ) ) {
			var to = panel.getBoundingClientRect(), bg = getComputedStyle( panel ).backgroundColor;
			g.set( panel, { autoAlpha: 0 } );
			skin( trigger.getBoundingClientRect(), to, colour( trigger ), bg, function () {
				g.set( panel, { autoAlpha: 1 } );
				g.from( body.children, { y: 14, autoAlpha: 0, duration: 0.32, stagger: 0.045, ease: 'power3.out', clearProps: 'all' } );
				focusFirst();
			} );
			return;
		} else {
			g.from( panel, { y: -18, autoAlpha: 0, duration: 0.24, ease: 'power3.out' } );
		}
	}
	function focusFirst() {
		var f = body.querySelector( '[autofocus]' ) || panel.querySelector( '.y7-ov__x' );
		if ( f && dlg.open ) { f.focus( { preventScroll: true } ); }
	}

	function open( type, data, from ) {
		if ( ! dlg ) { build(); }
		if ( ! views[ type ] ) { return; }
		if ( dlg.open ) { closing = false; dlg.close(); body.textContent = ''; }
		var shape = { discussion: 'drawer', my: 'drawer' }[ type ] || type;
		trigger       = from || document.activeElement;
		dlg.className = 'y7-ov y7-ov--' + shape;
		body.textContent = '';
		views[ type ]( data || {} );
		document.documentElement.classList.add( 'y7-lock' );
		dlg.showModal();
		enter( shape );
		focusFirst();
	}

	function close() {
		if ( ! dlg || ! dlg.open || closing ) { return; }
		if ( ! motion() ) { dlg.close(); return; }
		closing = true;
		var g = window.gsap, end = function () { if ( closing ) { dlg.close(); } };
		g.killTweensOf( panel );
		dlg.querySelectorAll( '.y7-skin' ).forEach( function ( s ) { g.killTweensOf( s ); s.remove(); } );
		if ( phone.matches ) {
			g.to( panel, { yPercent: 100, duration: 0.26, ease: 'power2.in', onComplete: end } );
		} else if ( dlg.classList.contains( 'y7-ov--drawer' ) ) {
			g.to( panel, { xPercent: 'rtl' === getComputedStyle( panel ).direction ? -100 : 100, duration: 0.26, ease: 'power2.in', onComplete: end } );
		} else {
			g.to( panel, { y: 10, scale: 0.97, autoAlpha: 0, duration: 0.18, ease: 'power2.in', onComplete: end } );
		}
	}

	/* ---------- What each overlay shows ---------- */
	var views = {
		preview: function ( c ) {
			title.textContent = c.kind || 'معاينة';
			if ( c.img ) {
				var m = el( 'div', 'y7-ov__media' );
				m.appendChild( img( c.img ) );
				add( m );
			}
			add( el( 'h3', 'y7-ov__h', c.title ), c.meta ? el( 'p', 'y7-ov__meta', c.meta ) : null, c.text ? el( 'p', '', c.text ) : null );
			add( acts( link( 'yh-btn yh-btn--gold', 'افتح الصفحة كاملة', c.url ) ) );
		},
		info: function ( c ) {
			title.textContent = c.title || '';
			add( el( 'p', '', c.text ) );
		},
		media: function ( c ) {
			title.textContent = c.kind || 'فيديو';
			var m = el( 'div', 'y7-ov__media' ), f = el( 'iframe' );
			f.src             = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent( c.yt ) + '?autoplay=1&rel=0';
			f.title           = c.title;
			f.allow           = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
			f.allowFullscreen = true;
			m.appendChild( f );
			var a = link( 'y7-chipbtn', 'شاهده على يوتيوب', c.url );
			a.target = '_blank';
			a.rel    = 'noopener';
			add( m, el( 'h3', 'y7-ov__h', c.title ), acts( a ) );
		},
		discussion: function ( c ) {
			title.textContent = c.open ? 'التعليقات' : 'النقاش';
			add( el( 'h3', 'y7-ov__h', c.title ) );
			if ( ! c.open ) {
				add( el( 'p', '', 'لا تُفتح التعليقات على البيانات الرسمية. ناقشها مع الأعضاء في المجالس.' ), acts( link( 'yh-btn yh-btn--gold', 'المجالس', cfg.groups ) ) );
				return;
			}
			var list = el( 'ul', 'y7-cmts' ), note = el( 'p', 'y7-ov__meta', 'تُحمَّل التعليقات…' ), mine = ++seq;
			note.setAttribute( 'role', 'status' );
			add( note, list );
			fetch( cfg.rest + 'wp/v2/comments?per_page=30&order=asc&post=' + encodeURIComponent( c.id ) )
				.then( function ( r ) { if ( ! r.ok ) { throw new Error( r.status ); } return r.json(); } )
				.then( function ( rows ) {
					if ( mine !== seq ) { return; }
					note.textContent = rows.length ? '' : 'لا تعليقات بعد. اكتب أول تعليق.';
					rows.forEach( function ( r ) { list.appendChild( comment( r ) ); } );
				} )
				.catch( function () { if ( mine === seq ) { note.textContent = 'تعذّر تحميل التعليقات. افتح الصفحة لتقرأها.'; } } );
			add( cfg.user ? form( c, list, note ) : acts( link( 'yh-btn yh-btn--gold', 'سجّل الدخول لتعلّق', cfg.login ), link( 'y7-chipbtn', 'افتح الصفحة', c.url ) ) );
		},
		search: function () {
			title.textContent = 'ابحث في يفقهون';
			var box = el( 'form', 'y7-sbox' ), i = el( 'input' ), hits = el( 'ul', 'y7-shits' ), note = el( 'p', 'y7-ov__meta' ), timer = 0;
			i.type        = 'search';
			i.placeholder = 'درس، كتاب، سؤال، خبر';
			i.value       = lastQ;
			i.setAttribute( 'autofocus', '' );
			i.setAttribute( 'aria-label', 'كلمات البحث' );
			note.setAttribute( 'role', 'status' );
			box.appendChild( i );
			var fast = el( 'div', 'y7-quick' );
			add( box, fast, note, hits );
			function quick( q ) {
				fast.textContent = '';
				api.quick.filter( function ( a ) { return ! q || ( a.label + ' ' + ( a.hint || '' ) ).indexOf( q ) > -1; } ).slice( 0, q ? 3 : 9 ).forEach( function ( a ) {
					var b = a.url ? link( '', a.label, a.url ) : el( 'button', '', a.label );
					if ( a.run ) { b.type = 'button'; b.addEventListener( 'click', a.run ); }
					fast.appendChild( b );
				} );
			}
			// Down and up walk through the actions and results; up from the first returns to the field.
			body.onkeydown = function ( e ) {
				if ( 'ArrowDown' !== e.key && 'ArrowUp' !== e.key ) { return; }
				var all = [ i ].concat( [].slice.call( body.querySelectorAll( '.y7-quick > *, .y7-shits a' ) ) ), to = all[ all.indexOf( document.activeElement ) + ( 'ArrowDown' === e.key ? 1 : -1 ) ];
				if ( to ) { e.preventDefault(); to.focus(); }
			};
			function run() {
				var q = lastQ = i.value.trim(), mine = ++seq;
				quick( q );
				if ( q.length < 2 ) { hits.textContent = ''; note.textContent = 'اكتب كلمتين أو أكثر.'; return; }
				note.textContent = 'يبحث…';
				api.ask( q ).then( function ( rows ) {
					if ( mine !== seq ) { return; }
					hits.textContent = '';
					note.textContent = rows.length ? '' : 'لا نتائج لهذه الكلمات. جرّب كلمة أعم.';
					rows.forEach( function ( r ) {
						var li = el( 'li' ), a = link( '', '', r.url );
						a.append( el( 'em', '', r.type ), el( 'strong', '', r.title ), 'درس' === r.type ? '' : el( 'small', '', r.text ) );
						li.appendChild( a );
						hits.appendChild( li );
					} );
				} ).catch( function () { if ( mine === seq ) { note.textContent = 'تعذّر البحث الآن. تحقّق من الاتصال وأعد المحاولة.'; } } );
			}
			i.addEventListener( 'input', function () { clearTimeout( timer ); timer = setTimeout( run, 260 ); } );
			box.addEventListener( 'submit', function ( e ) { e.preventDefault(); clearTimeout( timer ); run(); } );
			run();
		}
	};

	function comment( r ) {
		var li = el( 'li' ), p = el( 'p' );
		// Rendered HTML is read as text only.
		p.textContent = new DOMParser().parseFromString( r.content.rendered, 'text/html' ).body.textContent.trim();
		li.append( el( 'b', '', r.author_name ), p );
		return li;
	}
	function form( c, list, note ) {
		var f = el( 'form', 'y7-cform' ), t = el( 'textarea' ), b = el( 'button', 'yh-btn yh-btn--gold', 'انشر التعليق' );
		t.required = true;
		t.value    = drafts[ c.id ] || '';
		t.setAttribute( 'aria-label', 'تعليقك' );
		t.placeholder = 'اكتب تعليقك';
		t.addEventListener( 'input', function () { drafts[ c.id ] = t.value; } );
		f.append( t, b );
		f.addEventListener( 'submit', function ( e ) {
			e.preventDefault();
			b.disabled = true;
			fetch( cfg.rest + 'wp/v2/comments', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': cfg.nonce },
				body: JSON.stringify( { post: c.id, content: t.value } )
			} ).then( function ( r ) { if ( ! r.ok ) { throw new Error( r.status ); } return r.json(); } )
				.then( function ( r ) {
					drafts[ c.id ] = t.value = '';
					note.textContent = 'approved' === r.status ? 'نُشر تعليقك.' : 'وصل تعليقك، ويظهر بعد مراجعته.';
					if ( 'approved' === r.status ) { list.appendChild( comment( r ) ); }
				} )
				.catch( function () { note.textContent = 'لم يُنشر التعليق. نصّك محفوظ هنا، أعد المحاولة.'; } )
				.then( function () { b.disabled = false; } );
		} );
		return f;
	}

	var api = window.yxOverlay = {
		open: open,
		close: close,
		// Lets another file add a view: fn gets the card data, the body element and a setter for the title.
		view: function ( name, fn ) { views[ name ] = function ( c ) { fn( c, body, function ( t ) { title.textContent = t; } ); }; },
		quick: [], // Quick actions shown in the search: { label, hint, run or url }.
		ask: function ( q, more ) {
			return fetch( cfg.rest + 'yx/v1/ask?q=' + encodeURIComponent( q ) + ( more || '' ) ).then( function ( r ) {
				if ( ! r.ok ) { throw new Error( r.status ); }
				return r.json();
			} );
		}
	};

	document.addEventListener( 'click', function ( e ) {
		var b = e.target.closest( '[data-overlay]' );
		if ( ! b ) { return; }
		e.preventDefault();
		var card = {};
		try { card = JSON.parse( b.dataset.card || '{}' ); } catch ( err ) { card = {}; }
		open( b.dataset.overlay, card, b );
	} );
}() );
