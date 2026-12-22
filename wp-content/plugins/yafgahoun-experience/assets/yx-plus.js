/* Yafgahoun personal layer: saved items, continue reading, reading comfort, listening, quote cards, my governorate,
   the daily question, the knowledge passport, the map challenge and quick actions in the search.
   Everything stays in this browser (one localStorage key); nothing is sent to the server. */
( function () {
	'use strict';

	var api = window.yxOverlay, cfg = window.yxPlus || {};
	if ( ! api ) { return; }
	var root   = document.documentElement;
	var reduce = matchMedia( '(prefers-reduced-motion: reduce)' );
	var $      = function ( s, r ) { return ( r || document ).querySelector( s ); };
	var $$     = function ( s, r ) { return [].slice.call( ( r || document ).querySelectorAll( s ) ); };
	var here   = location.pathname + location.search;
	var KEY    = 'yx_me';

	function el( tag, cls, text ) {
		var n = document.createElement( tag );
		if ( cls ) { n.className = cls; }
		if ( text ) { n.textContent = text; }
		return n;
	}
	function btn( cls, text, fn ) {
		var b = el( 'button', cls, text );
		b.type = 'button';
		if ( fn ) { b.addEventListener( 'click', fn ); }
		return b;
	}
	function count( n, one, two, few, many ) {
		return 1 === n ? one : 2 === n ? two : n + ' ' + ( n % 100 > 2 && n % 100 < 11 ? few : many );
	}

	/* ---------- the store ---------- */
	function read() {
		var d = {};
		try { d = JSON.parse( localStorage.getItem( KEY ) || '{}' ) || {}; } catch ( e ) {}
		d.saved  = Array.isArray( d.saved ) ? d.saved : [];
		d.read   = d.read || {};
		d.stamps = d.stamps || {};
		return d;
	}
	// Read again before every change, so two open tabs do not erase each other's items.
	function change( fn ) {
		var d = read();
		fn( d );
		try { localStorage.setItem( KEY, JSON.stringify( d ) ); } catch ( e ) { toast( 'المتصفح لا يسمح بالحفظ على هذا الجهاز.' ); }
		paint();
	}
	// Addresses are kept without the domain; only this site's own pages are ever stored or followed.
	function path( url ) {
		try {
			var u = new URL( url, location.href );
			return u.origin === location.origin ? u.pathname + u.search : '';
		} catch ( e ) { return ''; }
	}

	var tip, tipTimer;
	function toast( text, label, fn ) {
		if ( ! tip ) { tip = el( 'div', 'yp7-toast' ); tip.setAttribute( 'role', 'status' ); }
		( $( 'dialog[open]' ) || document.body ).appendChild( tip );
		tip.textContent = text;
		if ( label ) { tip.append( btn( '', label, function () { tip.classList.remove( 'is-on' ); fn(); } ) ); }
		tip.classList.add( 'is-on' );
		clearTimeout( tipTimer );
		tipTimer = setTimeout( function () { tip.classList.remove( 'is-on' ); }, label ? 7000 : 3200 );
	}

	// A note about the page is stale once a panel opens over it.
	function hush() { clearTimeout( tipTimer ); if ( tip ) { tip.classList.remove( 'is-on' ); } }

	/* ---------- 1. saved items ---------- */
	function isSaved( d, u ) { return d.saved.some( function ( s ) { return s.u === u; } ); }
	function toggle( u, t, k ) {
		if ( ! u ) { return; }
		var on = ! isSaved( read(), u );
		change( function ( d ) {
			d.saved = d.saved.filter( function ( s ) { return s.u !== u; } );
			if ( on ) { d.saved.unshift( { u: u, t: t, k: k || '' } ); d.saved = d.saved.slice( 0, 60 ); }
		} );
		toast( on ? 'حُفظ في ركنك.' : 'أُزيل من ركنك.', on ? 'افتح ركنك' : '', corner );
	}
	// Buttons follow the store: pressed when saved. Runs after every change and when new cards arrive.
	function paint() {
		var d = read(), n = Object.keys( d.stamps ).length;
		$$( '[data-save]' ).forEach( function ( b ) {
			var on = isSaved( d, path( b.dataset.save ) );
			b.setAttribute( 'aria-pressed', on );
			b.setAttribute( 'aria-label', on ? 'أزل من ركنك' : 'احفظ في ركنك' );
		} );
		$$( '[data-corner-n]' ).forEach( function ( x ) { x.textContent = d.saved.length || ''; x.hidden = ! d.saved.length; } );
		$$( '[data-stamps]' ).forEach( function ( x ) { stamps( x, d ); } );
		$$( '[data-stamps-n]' ).forEach( function ( x ) { x.textContent = n ? 'جمعت ' + n + ' من ' + STAMPS.length : 'لم تبدأ بعد'; } );
		$$( '[data-best]' ).forEach( function ( x ) { x.textContent = d.quiz ? 'أفضل نتيجة لك: ' + d.quiz + ' من ' + ROUNDS : ''; } );
	}
	document.addEventListener( 'click', function ( e ) {
		var s = e.target.closest( '[data-save]' ), o = e.target.closest( '[data-plus]' );
		if ( s ) { toggle( path( s.dataset.save ), s.dataset.title, s.dataset.kind ); }
		if ( o ) { ( { corner: corner, quiz: quiz } )[ o.dataset.plus ]( o ); }
	} );
	document.addEventListener( 'yx:cards', paint );

	/* ---------- 8. the knowledge passport ---------- */
	var STAMPS = [
		[ 'yf_lecture', 'درس' ], [ 'yf_book', 'كتاب' ], [ 'yf_fatwa', 'استفتاء' ], [ 'yf_article', 'مقالة' ],
		[ 'yf_statement', 'بيان' ], [ 'post', 'خبر' ], [ 'daily', 'سؤال اليوم' ], [ 'quiz', 'تحدي الخريطة' ]
	];
	function stamps( ul, d ) {
		ul.textContent = '';
		STAMPS.forEach( function ( s ) {
			var li = el( 'li', d.stamps[ s[0] ] ? 'is-on' : '', s[1] );
			li.append( el( 'span', 'screen-reader-text', d.stamps[ s[0] ] ? ' (مختوم)' : ' (لم يُختم)' ) );
			ul.append( li );
		} );
	}
	function stamp( key ) {
		var d = read(), s = STAMPS.filter( function ( x ) { return x[0] === key; } )[0];
		if ( ! s || d.stamps[ key ] ) { return; }
		change( function ( x ) { x.stamps[ key ] = 1; } );
		var n = Object.keys( d.stamps ).length + 1;
		if ( n === STAMPS.length ) {
			toast( 'أكملت جواز المعرفة، ' + STAMPS.length + ' أختام.', 'اصنع بطاقتك', function () {
				quote( { text: 'أكملتُ جواز المعرفة في يفقهون: درس وكتاب واستفتاء ومقالة وبيان وخبر.', from: 'جواز المعرفة' } );
			} );
		} else { toast( 'خُتم «' + s[1] + '» في جواز المعرفة. ' + n + ' من ' + STAMPS.length + '.', 'افتح ركنك', corner ); }
	}

	/* ---------- the corner: everything the visitor keeps, in one drawer ---------- */
	function corner( from ) { hush(); api.open( 'my', {}, from && from.nodeType ? from : null ); }
	function row( u, t, k, extra ) {
		var li = el( 'li' ), a = el( 'a' );
		a.href = u;
		a.append( el( 'em', '', k ), el( 'strong', '', t ) );
		li.append( a );
		if ( extra ) { li.append( extra ); }
		return li;
	}
	api.view( 'my', function ( c, body, title ) {
		title( 'ركنك' );
		var d = read(), more = Object.keys( d.read ).map( function ( u ) { return Object.assign( { u: u }, d.read[ u ] ); } )
			.filter( function ( r ) { return r.p > 0.05 && r.p < 0.95; } ).sort( function ( a, b ) { return b.at - a.at; } ).slice( 0, 4 );
		if ( more.length ) {
			var go = el( 'ul', 'yp7-list' );
			more.forEach( function ( r ) {
				var bar = el( 'span', 'yp7-bar' );
				bar.style.setProperty( '--p', r.p );
				go.append( row( r.u, r.t, 'وصلت إلى ' + Math.round( r.p * 100 ) + '%', bar ) );
			} );
			body.append( el( 'h3', 'yp7-h', 'أكمل القراءة' ), go );
		}
		var list = el( 'ul', 'yp7-list' );
		d.saved.forEach( function ( s ) {
			var li = row( s.u, s.t, s.k || 'محفوظ' ), x = btn( 'yp7-x', 'أزل', function () {
				change( function ( z ) { z.saved = z.saved.filter( function ( y ) { return y.u !== s.u; } ); } );
				li.remove();
				if ( ! list.children.length ) { list.replaceWith( empty() ); }
				( $( '.yp7-x', body ) || $( '.y7-ov__x' ) ).focus();
			} );
			x.setAttribute( 'aria-label', 'أزل «' + s.t + '»' );
			li.append( x );
			list.append( li );
		} );
		function empty() { return el( 'p', 'y7-ov__meta', 'لا محفوظات بعد. اضغط علامة الحفظ على أي خبر أو درس أو مقالة وتجده هنا.' ); }
		body.append( el( 'h3', 'yp7-h', 'محفوظاتك' ), d.saved.length ? list : empty() );

		var st = el( 'ul', 'yp7-stamps' );
		stamps( st, d );
		body.append( el( 'h3', 'yp7-h', 'جواز المعرفة' ), st, el( 'p', 'y7-ov__meta', 'افتح مادة من كل نوع واقرأها قليلاً، فيُختم جوازك.' ) );

		var sel = el( 'select', 'yp7-select' );
		sel.append( new Option( 'اختر محافظتك', '' ) );
		Object.keys( cfg.govs || {} ).forEach( function ( k ) { sel.append( new Option( cfg.govs[ k ], k, false, k === d.gov ) ); } );
		sel.setAttribute( 'aria-label', 'محافظتك' );
		var news = el( 'a', 'y7-chipbtn', 'أخبار محافظتك' );
		var link = function () { news.hidden = ! sel.value; news.href = cfg.news + '#gov-' + sel.value; };
		sel.addEventListener( 'change', function () {
			change( function ( z ) { z.gov = sel.value; } );
			link();
			gov();
			if ( sel.value ) { toast( 'محافظتك الآن: ' + cfg.govs[ sel.value ] + '. تفتح الخريطة والممثلية عليها.' ); }
		} );
		link();
		var line = el( 'div', 'yp7-gov' );
		line.append( sel, news );
		body.append( el( 'h3', 'yp7-h', 'محافظتك' ), line );

		// Two presses to erase: the first asks.
		var wipe = btn( 'yp7-wipe', 'امسح ركني من هذا الجهاز', function () {
			if ( ! wipe.dataset.sure ) { wipe.dataset.sure = '1'; wipe.textContent = 'اضغط مرة أخرى لمسح الكل'; return; }
			try { localStorage.removeItem( KEY ); } catch ( e ) {}
			paint();
			api.close();
		} );
		body.append( el( 'p', 'y7-ov__meta yp7-note', 'كل هذا محفوظ في متصفحك وحده، ولا يصل إلى الموقع.' ), wipe );
	} );

	/* ---------- 6. my governorate ---------- */
	function gov() {
		var k = read().gov, name = k && ( cfg.govs || {} )[ k ];
		if ( ! name ) { return; }
		var node = $( '.yh-hero__map .ym__gov[data-gov="' + k + '"]' ), sel = $( '#y7-gov' );
		if ( node ) { node.dispatchEvent( new MouseEvent( 'click', { bubbles: true } ) ); }
		if ( sel ) {
			var o = [].slice.call( sel.options ).filter( function ( x ) { return x.textContent.indexOf( name.split( ' ' )[0] ) > -1; } )[0];
			if ( o ) { sel.value = o.value; sel.dispatchEvent( new Event( 'change', { bubbles: true } ) ); }
		}
	}
	addEventListener( 'load', gov );

	/* ---------- 3. quote card ---------- */
	var LOOKS = {
		'أخضر': [ '#123f3b', '#0f1816', '#f4f0e6', '#d6b67a' ],
		'عاجي': [ '#f8f5ec', '#ece4d2', '#182220', '#8f6a2c' ],
		'ذهبي': [ '#d6b67a', '#a97e38', '#182220', '#123f3b' ]
	};
	function quote( c ) { hush(); api.open( 'quote', c ); }
	function lines( x, text, max ) {
		var out = [], cur = '';
		text.split( /\s+/ ).forEach( function ( w ) {
			if ( cur && x.measureText( cur + ' ' + w ).width > max ) { out.push( cur ); cur = w; } else { cur = cur ? cur + ' ' + w : w; }
		} );
		return out.concat( cur );
	}
	function draw( cv, c, look, mark ) {
		var x = cv.getContext( '2d' ), W = cv.width, H = cv.height, k = LOOKS[ look ], css = getComputedStyle( root );
		var disp = css.getPropertyValue( '--yx-font-display' ) || 'serif', ui = css.getPropertyValue( '--yx-font-ui' ) || 'sans-serif';
		var bg = x.createLinearGradient( 0, 0, 0, H );
		bg.addColorStop( 0, k[0] );
		bg.addColorStop( 1, k[1] );
		x.fillStyle = bg;
		x.fillRect( 0, 0, W, H );
		// The brand diamond lattice, faint.
		x.strokeStyle = k[3];
		x.globalAlpha = 0.13;
		x.lineWidth   = 2;
		for ( var i = -H; i < W + H; i += 135 ) { x.beginPath(); x.moveTo( i, 0 ); x.lineTo( i + H, H ); x.moveTo( i, 0 ); x.lineTo( i - H, H ); x.stroke(); }
		x.globalAlpha = 1;
		x.lineWidth   = 3;
		x.strokeRect( 48, 48, W - 96, H - 96 );
		x.direction = 'rtl';
		x.textAlign = 'center';
		x.fillStyle = k[2];
		var size = 76, ls;
		do { size -= 4; x.font = '700 ' + size + 'px ' + disp; ls = lines( x, '«' + c.text + '»', W - 240 ); } while ( size > 34 && ls.length * size * 1.75 > H - 560 );
		var y = 250 + ( H - 560 - ls.length * size * 1.75 ) / 2 + size;
		ls.forEach( function ( l, n ) { x.fillText( l, W / 2, y + n * size * 1.75 ); } );
		if ( mark ) { x.drawImage( mark, W / 2 - 55, 100, 110, 110 ); }
		x.fillStyle = k[3];
		x.font      = '600 34px ' + ui;
		lines( x, c.from, W - 260 ).slice( 0, 2 ).forEach( function ( l, n ) { x.fillText( l, W / 2, H - 220 + n * 52 ); } );
		x.fillStyle = k[2];
		x.font      = '500 28px ' + ui;
		x.fillText( 'مؤسسة يفقهون', W / 2, H - 100 );
	}
	api.view( 'quote', function ( c, body, title ) {
		title( 'بطاقة اقتباس' );
		var cv = el( 'canvas', 'yp7-card' ), look = 'أخضر', mark = new Image(), looks = el( 'div', 'yp7-looks' );
		cv.width  = 1080;
		cv.height = 1350;
		cv.setAttribute( 'role', 'img' );
		cv.setAttribute( 'aria-label', c.text + '، ' + c.from );
		var go = function () { draw( cv, c, look, mark.complete && mark.naturalWidth ? mark : null ); };
		Object.keys( LOOKS ).forEach( function ( n ) {
			var b = btn( '', n, function () { look = n; $$( 'button', looks ).forEach( function ( z ) { z.setAttribute( 'aria-pressed', z === b ); } ); go(); } );
			b.style.setProperty( '--a', LOOKS[ n ][0] );
			b.style.setProperty( '--b', LOOKS[ n ][3] );
			b.setAttribute( 'aria-pressed', n === look );
			looks.append( b );
		} );
		looks.setAttribute( 'role', 'group' );
		looks.setAttribute( 'aria-label', 'لون البطاقة' );
		mark.onload = go;
		mark.src    = cfg.mark;
		go();
		document.fonts.ready.then( go );
		var file = function ( fn ) { cv.toBlob( function ( b ) { fn( new File( [ b ], 'yafgahoun.png', { type: 'image/png' } ) ); }, 'image/png' ); };
		var row  = el( 'div', 'y7-ov__acts' );
		row.append( btn( 'yh-btn yh-btn--gold', 'نزّل الصورة', function () {
			file( function ( f ) {
				var a = el( 'a' );
				a.href     = URL.createObjectURL( f );
				a.download = f.name;
				a.click();
				setTimeout( function () { URL.revokeObjectURL( a.href ); }, 4000 );
			} );
		} ) );
		if ( navigator.canShare && navigator.canShare( { files: [ new File( [ '' ], 'a.png', { type: 'image/png' } ) ] } ) ) {
			row.append( btn( 'y7-chipbtn', 'شاركها', function () { file( function ( f ) { navigator.share( { files: [ f ] } ).catch( function () {} ); } ); } ) );
		}
		body.append( cv, looks, row );
	} );

	/* ---------- 9. the map challenge ---------- */
	var ROUNDS = 8;
	function quiz( from ) { hush(); api.open( 'quiz', {}, from && from.nodeType ? from : null ); }
	api.view( 'quiz', function ( c, body, title ) {
		title( 'تحدي الخريطة' );
		var src = $( '.ym__svg' ), ask = el( 'p', 'yp7-ask' ), note = el( 'p', 'y7-ov__meta' ), box = el( 'div', 'ym is-in yp7-map' );
		if ( ! src ) { return; }
		var svg = src.cloneNode( true ), govs = $$( '.ym__gov', svg ), n = 0, score = 0, want, busy = false;
		$$( '.ym__links, .ym__dot, .ym__ping', svg ).forEach( function ( z ) { z.remove(); } );
		$$( '.ym__pin', svg ).forEach( function ( p ) { p.setAttribute( 'class', 'ym__pin' ); } );
		svg.setAttribute( 'aria-label', 'خريطة العراق: اختر المحافظة المطلوبة' );
		var clean = function () {
			govs.forEach( function ( g ) { g.setAttribute( 'class', 'ym__gov' ); g.setAttribute( 'tabindex', '0' ); g.removeAttribute( 'aria-pressed' ); } );
			$$( '.ym__pin', svg ).forEach( function ( p ) { p.classList.remove( 'is-on' ); } );
		};
		ask.setAttribute( 'role', 'status' );
		note.setAttribute( 'role', 'status' );
		box.append( svg );
		body.append( ask, box, note );
		var bag;
		var next = function () {
			busy = false;
			clean();
			if ( n === ROUNDS ) { end(); return; }
			want = bag[ n++ ];
			ask.innerHTML = '';
			ask.append( 'أين تقع ', el( 'strong', '', want.getAttribute( 'aria-label' ) ), '؟' );
			note.textContent = 'السؤال ' + n + ' من ' + ROUNDS + '، أصبت ' + score + '. حدود المحافظات على الخريطة تقريبية.';
		};
		var start = function () {
			n = score = 0;
			bag = govs.slice();
			for ( var i = bag.length - 1; i > 0; i-- ) { var j = Math.floor( Math.random() * ( i + 1 ) ), t = bag[ i ]; bag[ i ] = bag[ j ]; bag[ j ] = t; }
			box.hidden = false;
			next();
		};
		var name = function ( g ) { var p = $( '[data-pin="' + g.dataset.gov + '"]', svg ); if ( p ) { p.classList.add( 'is-on' ); p.parentNode.append( p ); } };
		var answer = function ( g ) {
			if ( busy ) { return; }
			busy = true;
			var ok = g === want;
			score += ok ? 1 : 0;
			g.classList.add( ok ? 'is-right' : 'is-wrong' );
			want.classList.add( 'is-right' );
			name( want );
			if ( ! ok ) { name( g ); }
			note.textContent = ok ? 'أصبت.' : 'هذه ' + g.getAttribute( 'aria-label' ) + '، والصواب هو المضيء.';
			setTimeout( function () { if ( svg.isConnected ) { next(); } }, ok ? 900 : 1900 );
		};
		svg.addEventListener( 'click', function ( e ) { var g = e.target.closest( '.ym__gov' ); if ( g ) { answer( g ); } } );
		svg.addEventListener( 'keydown', function ( e ) {
			var g = e.target.closest( '.ym__gov' );
			if ( g && ( 'Enter' === e.key || ' ' === e.key ) ) { e.preventDefault(); answer( g ); }
		} );
		var end = function () {
			box.hidden = true;
			var best = read().quiz || 0, acts = el( 'div', 'y7-ov__acts' );
			change( function ( d ) { d.quiz = Math.max( best, score ); } );
			ask.innerHTML = '';
			ask.append( 'أصبت ', el( 'strong', '', score + ' من ' + ROUNDS ) );
			note.textContent = score === ROUNDS ? 'تعرف العراق شبراً شبراً.' : score > best && best ? 'تجاوزت أفضل نتيجة لك.' : 'أعد المحاولة، فالمحافظات تتغيّر كل مرة.';
			acts.append( btn( 'yh-btn yh-btn--gold', 'العب مرة أخرى', function () { acts.remove(); start(); } ) );
			body.append( acts );
			acts.firstChild.focus();
			stamp( 'quiz' );
		};
		start();
	} );

	/* ---------- 7. the daily question ---------- */
	var day = $( '[data-daily]' );
	if ( day ) {
		var set = [];
		try { set = JSON.parse( $( '.yp7-daily__data', day ).textContent ); } catch ( e ) {}
		// The same question for everyone on the same Iraqi day.
		var today = Math.floor( ( Date.now() + 3 * 36e5 ) / 864e5 ), q = set[ today % ( set.length || 1 ) ];
		if ( q ) {
			var show = $( '[data-daily-show]', day ), ans = $( '[data-daily-a]', day ), card = $( '[data-daily-card]', day ), full = $( '[data-daily-url]', day );
			$( '[data-daily-q]', day ).textContent = q.q;
			ans.textContent = q.a;
			full.href       = q.url;
			show.addEventListener( 'click', function () {
				day.classList.add( 'is-open' );
				$( '.yp7-daily__a', day ).hidden = false;
				show.hidden = true;
				ans.focus( { preventScroll: true } );
				stamp( 'daily' );
			} );
			card.addEventListener( 'click', function () { quote( { text: q.q, from: 'سؤال اليوم' } ); } );
		}
	}

	/* ---------- reading pages: 2, 3, 4 and 5 ---------- */
	var main = $( '.yp-main' ), kind = ( document.body.className.match( /\bsingle-(yf_\w+|post)\b/ ) || [] )[1];
	if ( main && kind ) {
		setTimeout( function () { stamp( 'yf_study' === kind ? 'yf_article' : kind ); }, 8000 );
		var name = $( '.yp-title' ).textContent.trim(), label = ( STAMPS.filter( function ( s ) { return s[0] === kind; } )[0] || [ '', 'مادة' ] )[1];
		var prose = $$( '.yp-prose', main ).filter( function ( p ) { return p.textContent.trim().length > 40; } )[0];
		var bar = el( 'div', 'yp7-tools' );
		bar.setAttribute( 'role', 'toolbar' );
		bar.setAttribute( 'aria-label', 'أدوات القراءة' );
		var keep = btn( 'yp7-t yp7-save', '' );
		keep.innerHTML     = cfg.icon + '<span>احفظ</span>';
		keep.dataset.save  = here;
		keep.dataset.title = name;
		keep.dataset.kind  = label;
		if ( prose ) { reading(); } else { bar.append( keep ); main.prepend( bar ); }
	}
	function reading() {
		var words = prose.textContent.trim().split( /\s+/ ).length, mins = Math.max( 1, Math.round( words / 180 ) );
		bar.append( el( 'span', 'yp7-time', 'قراءة ' + count( mins, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة' ) ), keep );

		// 5. Text size, night page and a page with nothing else on it.
		var size = function ( n ) {
			change( function ( d ) { d.size = Math.max( -1, Math.min( 4, ( d.size || 0 ) + n ) ); } );
			main.style.setProperty( '--yp7-size', read().size || 0 );
		};
		var less = btn( 'yp7-t yp7-t--s', 'أ', function () { size( -1 ); } ), plus = btn( 'yp7-t yp7-t--l', 'أ', function () { size( 1 ); } );
		less.setAttribute( 'aria-label', 'صغّر الخط' );
		plus.setAttribute( 'aria-label', 'كبّر الخط' );
		var night = btn( 'yp7-t', 'ليلي', function () { var on = root.classList.toggle( 'yp7-night' ); night.setAttribute( 'aria-pressed', on ); change( function ( d ) { d.night = on; } ); } );
		var focus = btn( 'yp7-t', 'تركيز', function () { lone( ! root.classList.contains( 'yp7-focus' ) ); } );
		var lone  = function ( on ) { root.classList.toggle( 'yp7-focus', on ); focus.setAttribute( 'aria-pressed', on ); focus.textContent = on ? 'اخرج من التركيز' : 'تركيز'; };
		document.addEventListener( 'keydown', function ( e ) { if ( 'Escape' === e.key && ! $( 'dialog[open]' ) ) { lone( false ); } } );
		focus.setAttribute( 'aria-pressed', 'false' );
		root.classList.toggle( 'yp7-night', !! read().night );
		night.setAttribute( 'aria-pressed', !! read().night );
		size( 0 );
		bar.append( less, plus, night, focus );

		// 3. A card from the selected words, or from the first sentence.
		var src = name + ( location.hostname ? '، ' + label : '' );
		var card = function ( t ) {
			t = t.replace( /\s+/g, ' ' ).trim();
			if ( t.length > 320 ) { toast( 'النص طويل على بطاقة واحدة. حدّد جملة أو جملتين.' ); return; }
			quote( { text: t, from: src } );
		};
		bar.append( btn( 'yp7-t', 'بطاقة اقتباس', function () {
			var one = ( prose.textContent.replace( /\s+/g, ' ' ).trim().match( /^.{20,300}?[.؟!:،](?=\s|$)/ ) || [] )[0];
			if ( one ) { card( one ); } else { toast( 'حدّد جملة من النص أولاً.' ); }
		} ) );
		var pill = btn( 'yp7-pill', 'اصنع منها بطاقة' ), held = '', wait;
		pill.hidden = true;
		document.body.append( pill );
		pill.addEventListener( 'pointerdown', function ( e ) { e.preventDefault(); } );
		pill.addEventListener( 'click', function () { pill.hidden = true; card( held ); } );
		document.addEventListener( 'selectionchange', function () {
			clearTimeout( wait );
			wait = setTimeout( function () {
				var s = getSelection(), t = String( s ).trim();
				if ( t.length < 12 || ! s.rangeCount || ! main.contains( s.getRangeAt( 0 ).commonAncestorContainer ) ) { pill.hidden = true; return; }
				held = t;
				var r = s.getRangeAt( 0 ).getBoundingClientRect();
				pill.style.setProperty( '--x', Math.max( 90, Math.min( innerWidth - 90, r.left + r.width / 2 ) ) + 'px' );
				pill.style.setProperty( '--y', Math.max( 8, Math.min( innerHeight - 60, r.bottom + 10 ) ) + 'px' );
				pill.hidden = false;
			}, 250 );
		} );

		// 4. Listening uses the device's own Arabic voice; without one the button never shows.
		var synth = window.speechSynthesis;
		if ( synth ) {
			var say = btn( 'yp7-t', 'استمع', function () { if ( talk ) { quiet(); } else { speak(); } } ), talk = 0, live = [];
			var voice = function () { return synth.getVoices().filter( function ( v ) { return /^ar\b/i.test( v.lang ); } )[0]; };
			var ready = function () { if ( voice() && ! say.isConnected ) { bar.append( say ); } };
			var quiet  = function () { talk = 0; synth.cancel(); say.textContent = 'استمع'; $$( '.yp7-said', prose ).forEach( function ( p ) { p.classList.remove( 'yp7-said' ); } ); };
			var speak = function () {
				var ps = $$( 'p, li, h2, h3, blockquote', prose ).filter( function ( p ) { return p.textContent.trim() && ! p.querySelector( 'p' ); } );
				ps = ps.length ? ps : [ prose ];
				synth.cancel();
				live = [];
				var mine = ++talk + Date.now();
				talk = mine;
				say.textContent = 'أوقف القراءة';
				ps.forEach( function ( p ) {
					// Short pieces: some browsers go silent in the middle of a long one.
					( p.textContent.replace( /\s+/g, ' ' ).match( /.{1,180}(?:[.،؛؟!:]|\s|$)/g ) || [] ).forEach( function ( part ) {
						var u = new SpeechSynthesisUtterance( part );
						u.voice   = voice();
						u.lang    = u.voice.lang;
						u.onstart = function () { if ( talk === mine ) { $$( '.yp7-said', prose ).forEach( function ( z ) { z.classList.remove( 'yp7-said' ); } ); p.classList.add( 'yp7-said' ); } };
						live.push( u );
						synth.speak( u );
					} );
				} );
				live[ live.length - 1 ].onend = function () { if ( talk === mine ) { quiet(); } };
			};
			ready();
			if ( synth.addEventListener ) { synth.addEventListener( 'voiceschanged', ready ); }
			addEventListener( 'pagehide', function () { synth.cancel(); } );
		}
		( prose.closest( '.yp-a, .yh-pane' ) || prose ).before( bar );

		// 2. Where the reader stopped, and the line that shows how far they are.
		var line = el( 'div', 'yp7-line' ), top = function () { return prose.getBoundingClientRect().top + scrollY; }, raf = 0, last = 0;
		var span = function () { return Math.max( 1, prose.offsetHeight - innerHeight * 0.6 ); };
		var at   = function () { return Math.max( 0, Math.min( 1, ( scrollY - top() + innerHeight * 0.3 ) / span() ) ); };
		var long = prose.offsetHeight > innerHeight;
		if ( ! long ) { return; }
		document.body.append( line );
		var old = read().read[ here ];
		if ( old && old.p > 0.08 && old.p < 0.95 && ! location.hash ) {
			toast( 'وقفت عند ' + Math.round( old.p * 100 ) + '% من النص.', 'أكمل من هناك', function () {
				scrollTo( { top: top() - innerHeight * 0.3 + old.p * span(), behavior: reduce.matches ? 'auto' : 'smooth' } );
			} );
		}
		addEventListener( 'scroll', function () {
			if ( raf ) { return; }
			raf = requestAnimationFrame( function () {
				raf = 0;
				var p = at();
				line.style.setProperty( '--p', p );
				if ( p > 0.05 && Date.now() - last > 1500 ) { last = Date.now(); note( p ); }
			} );
		}, { passive: true } );
		addEventListener( 'pagehide', function () { if ( at() > 0.05 ) { note( at() ); } } );
		function note( p ) {
			change( function ( d ) {
				d.read[ here ] = { t: name, p: Math.round( p * 100 ) / 100, at: Date.now() };
				// The twenty latest are enough.
				Object.keys( d.read ).sort( function ( a, b ) { return d.read[ b ].at - d.read[ a ].at; } ).slice( 20 ).forEach( function ( k ) { delete d.read[ k ]; } );
			} );
		}
	}

	/* ---------- 10. quick actions in the search ---------- */
	api.quick.push( { label: 'ركنك', hint: 'محفوظات مكتبتي حفظ جواز محافظتي', run: function () { corner(); } } );
	if ( day ) { api.quick.push( { label: 'سؤال اليوم', run: function () { api.close(); setTimeout( function () { day.scrollIntoView( { block: 'center', behavior: reduce.matches ? 'auto' : 'smooth' } ); }, 320 ); } } ); }
	if ( $( '.ym__svg' ) ) { api.quick.push( { label: 'تحدي الخريطة', hint: 'لعبة محافظات العراق', run: function () { quiz(); } } ); }
	( cfg.links || [] ).forEach( function ( l ) { api.quick.push( { label: l[0], hint: l[2], url: l[1] } ); } );

	paint();
}() );
