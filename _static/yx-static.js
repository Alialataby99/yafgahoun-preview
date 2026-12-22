/* Static preview mode: the pages are a snapshot, so the parts that need the WordPress server
   (assistant answers, likes, forms) are answered here in the browser and marked as a demo. */
(function () {
	'use strict';
	var ROOT = window.YX_STATIC_ROOT || '';
	var index = null;

	function loadIndex() {
		if ( ! index) {
			index = window.__yxFetch( ROOT + '/_static/ask.json' ).then( function (r) { return r.json(); } );
		}
		return index;
	}

	// Arabic-aware light normalisation so «الانتخابات» matches «انتخابات» and hamza forms match.
	function norm(s) {
		return (s || '').replace( /[\u064B-\u0652\u0640]/g, '' ).replace( /[أإآ]/g, 'ا' ).replace( /ة/g, 'ه' ).replace( /ى/g, 'ي' ).toLowerCase();
	}
	function words(q) {
		return norm( q ).split( /[^\u0600-\u06FFa-z0-9]+/ ).map( function (w) { return w.replace( /^(وال|بال|فال|كال|لل|ال)/, '' ); } ).filter( function (w) { return w.length > 1; } );
	}

	function ask(q, type, mix) {
		var ws = words( q );
		return loadIndex().then(
			function (rows) {
				var hits = [];
				rows.forEach(
					function (r) {
						if (type && r.pt !== type) {
							return; }
						var t = norm( r.title ), b = norm( (r.question || '') + ' ' + (r.text || '') ), s = 0;
						ws.forEach( function (w) { if (t.indexOf( w ) > -1) { s += 3; } if (b.indexOf( w ) > -1) { s += 1; } } );
						if (s) {
							// Fatwas answer questions best, as on the live site.
							hits.push( { r: r, s: s + (r.pt === 'yf_fatwa' && ! type ? 0.5 : 0) } ); }
					}
				);
				hits.sort( function (a, b) { return b.s - a.s; } );
				if (mix) {
					// As on the live site: up to two of each kind, taking turns.
					var n = {};
					hits = hits.filter( function (h) { h.turn = n[h.r.pt] = (n[h.r.pt] || 0) + 1; return h.turn < 3; } );
					hits.sort( function (a, b) { return a.turn - b.turn; } );
				}
				return hits.slice( 0, 8 ).map(
					function (h, i) {
						var r = h.r, row = { title: r.title, type: r.type, url: r.url, img: '', text: (r.text || '').split( ' ' ).slice( 0, 20 ).join( ' ' ) };
						if (i === 0) {
							row.answer = r.text || ''; row.question = r.question || ''; }
						return row;
					}
				);
			}
		);
	}

	function json(data) {
		return new Response( JSON.stringify( data ), { status: 200, headers: { 'Content-Type': 'application/json' } } );
	}

	window.__yxFetch = window.fetch.bind( window );
	window.fetch = function (input, init) {
		var url = typeof input === 'string' ? input : input.url;
		if (url.indexOf( '/wp-json/yx/v1/ask' ) > -1) {
			var u = new URL( url, location.href );
			return ask( u.searchParams.get( 'q' ) || '', u.searchParams.get( 'type' ) || '', u.searchParams.has( 'mix' ) ).then( json );
		}
		if (url.indexOf( '/wp-json/yx/v1/like' ) > -1) {
			var btn = document.querySelector( '[data-like="' + JSON.parse( (init && init.body) || '{}' ).id + '"] [data-like-n]' );
			return Promise.resolve( json( { count: (parseInt( btn && btn.textContent, 10 ) || 0) } ) );
		}
		if (url.indexOf( '/wp-json/' ) > -1 || url.indexOf( 'admin-ajax.php' ) > -1) {
			return Promise.resolve( json( [] ) );
		}
		return window.__yxFetch( input, init );
	};

	function toast(msg) {
		var t = document.createElement( 'div' );
		t.className = 'yx-static-toast';
		t.setAttribute( 'role', 'status' );
		t.textContent = msg;
		document.body.appendChild( t );
		setTimeout( function () { t.classList.add( 'is-out' ); }, 3800 );
		setTimeout( function () { t.remove(); }, 4300 );
	}

	// Forms the page's own scripts did not take over would post to WordPress: show the demo note instead.
	window.addEventListener(
		'submit',
		function (e) {
			if (e.defaultPrevented) {
				return; }
			var f = e.target;
			e.preventDefault();
			if ((f.method || 'get').toLowerCase() === 'post') {
				toast( 'هذه نسخة عرض: النموذج يعمل ويُرسل فعلياً في الموقع الكامل، وهنا لا يُرسل شيء.' );
			} else {
				toast( 'البحث الكامل يعمل في الموقع الكامل. جرّب سؤال المساعد في هذه النسخة.' );
			}
		}
	);

	document.addEventListener(
		'DOMContentLoaded',
		function () {
			var b = document.createElement( 'div' );
			b.className = 'yx-static-badge';
			b.textContent = 'نسخة عرض تجريبية';
			b.title = 'صفحات ثابتة للمعاينة. الطلبات والنماذج لا تُرسل، والمحتوى المعلّم «تجريبي» للتوضيح فقط.';
			document.body.appendChild( b );
		}
	);
})();
