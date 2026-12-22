/* Yafgahoun Experience — sidebar behaviour, drawer, search shortcut, scroll reveal. */
(function () {
	'use strict';
	var root = document.documentElement;
	root.classList.add( 'yx-js' );

	var side = document.getElementById( 'yx-side' );
	if ( ! side) {
		return; }
	var nav     = side.querySelector( '.yx-nav' );
	var pill    = side.querySelector( '.yx-pill' );
	var search  = document.getElementById( 'yx-q' );
	var scrim   = document.querySelector( '.yx-scrim' );
	var menuBtn = document.querySelector( '.yx-dock__menu' );
	var railBtn = side.querySelector( '.yx-rail-btn' );
	var mobile  = window.matchMedia( '(max-width: 1023.98px)' );

	// The intro plays once per browser session.
	try {
		sessionStorage.setItem( 'yx-seen', '1' ); } catch (e) {
		}
		setTimeout(
			function () {
				root.classList.remove( 'yx-intro' ); },
			1400
		);

	// Hover pill follows the pointer between links.
	if (nav && pill) {
		nav.addEventListener(
			'pointerover',
			function (e) {
				var link = e.target.closest( '.yx-link' );
				if ( ! link || e.pointerType === 'touch') {
					return; }
				var top = link.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
				pill.style.setProperty( '--y', top + 'px' );
				pill.style.blockSize = link.offsetHeight + 'px';
				nav.classList.add( 'is-hovering' );
			}
		);
		nav.addEventListener(
			'pointerleave',
			function () {
				nav.classList.remove( 'is-hovering' ); }
		);
	}

	// Branches: one tab open at a time.
	side.addEventListener(
		'click',
		function (e) {
			var t = e.target.closest( '.yx-toggle' );
			if ( ! t) {
				return; }
			var open = t.getAttribute( 'aria-expanded' ) !== 'true';
			side.querySelectorAll( '.yx-toggle' ).forEach( function (x) { x.setAttribute( 'aria-expanded', x === t && open ? 'true' : 'false' ); } );
		}
	);

	// Light follows the pointer inside the glass.
	var glass = side.querySelector( '.yx-side__glass' );
	glass.addEventListener(
		'pointermove',
		function (e) {
			var r = glass.getBoundingClientRect();
			glass.style.setProperty( '--mx', e.clientX - r.left + 'px' );
			glass.style.setProperty( '--my', e.clientY - r.top + 'px' );
		}
	);

	// Headlines take turns; a hovered or focused one stays.
	var heads = side.querySelectorAll( '.yx-heads a' );
	if (heads.length > 1 && ! window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches) {
		var at = 0, box = side.querySelector( '.yx-heads' );
		setInterval(
			function () {
				if (document.hidden || box.matches( ':hover, :focus-within' )) {
					return; }
				heads[at].hidden = true;
				at               = (at + 1) % heads.length;
				heads[at].hidden = false;
			},
			6000
		);
	}

	// Collapsed menu: a tab's branches open beside it, on hover or with the left arrow.
	var fly = null, flyFrom = null, leave = 0;
	var closeFly = function (focus) {
		clearTimeout( leave );
		if (fly) {
			// Cleared first: removing a focused node fires focusout, which lands back here.
			var gone = fly;
			fly      = null;
			gone.remove();
			if (focus && flyFrom) {
				flyFrom.focus(); } }
	};
	var openFly = function (item) {
		var link = item.querySelector( '.yx-link' );
		if (fly && flyFrom === link) {
			clearTimeout( leave ); return; }
		closeFly();
		flyFrom = link;
		fly     = document.createElement( 'div' );
		fly.className = 'yx-fly';
		var t = document.createElement( 'strong' ), kids = item.querySelector( '.yx-sub ul' );
		t.textContent = link.textContent.trim();
		fly.appendChild( t );
		if (kids) {
			fly.appendChild( kids.cloneNode( true ) ); }
		document.body.appendChild( fly );
		var r = link.getBoundingClientRect(), s = side.getBoundingClientRect();
		fly.style.left = s.left - fly.offsetWidth - 10 + 'px';
		fly.style.top  = Math.max( 10, Math.min( r.top, window.innerHeight - fly.offsetHeight - 10 ) ) + 'px';
		fly.addEventListener( 'pointerenter', function () { clearTimeout( leave ); } );
		fly.addEventListener( 'pointerleave', function () { leave = setTimeout( closeFly, 180 ); } );
		fly.addEventListener( 'focusout', function (e) { if (fly && ! fly.contains( e.relatedTarget )) { closeFly(); } } );
		fly.addEventListener(
			'keydown',
			function (e) {
				var a = [].slice.call( fly.querySelectorAll( 'a' ) ), i = a.indexOf( document.activeElement );
				if (e.key === 'Escape' || e.key === 'ArrowRight') {
					e.preventDefault(); closeFly( true ); }
				if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
					e.preventDefault(); a[(i + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length].focus(); }
			}
		);
	};
	var railed = function () { return root.classList.contains( 'yx-rail' ) && ! mobile.matches; };
	side.querySelectorAll( '.yx-item' ).forEach(
		function (li) {
			li.addEventListener( 'pointerenter', function (e) { if (railed() && e.pointerType === 'mouse') { openFly( li ); } } );
			li.addEventListener( 'pointerleave', function () { leave = setTimeout( closeFly, 180 ); } );
			li.addEventListener(
				'keydown',
				function (e) {
					if (railed() && e.key === 'ArrowLeft' && li.querySelector( '.yx-sub' )) {
						e.preventDefault(); openFly( li ); fly.querySelector( 'a' ).focus(); }
				}
			);
		}
	);

	// Rail (collapsed) mode on desktop, remembered.
	if (railBtn) {
		var syncRail = function () {
			var rail = root.classList.contains( 'yx-rail' );
			railBtn.setAttribute( 'aria-expanded', rail ? 'false' : 'true' );
			railBtn.setAttribute( 'aria-label', rail ? 'توسيع القائمة' : 'تصغير القائمة' );
		};
		syncRail();
		railBtn.addEventListener(
			'click',
			function () {
				root.classList.toggle( 'yx-rail' );
				try {
					localStorage.setItem( 'yx-rail', root.classList.contains( 'yx-rail' ) ? '1' : '0' ); } catch (e) {
					}
					syncRail();
			}
		);
	}

	// Mobile drawer.
	function setOpen(open) {
		root.classList.toggle( 'yx-open', open );
		if (scrim) {
			scrim.hidden = ! open; }
		if (menuBtn) {
			menuBtn.setAttribute( 'aria-expanded', open ? 'true' : 'false' ); }
		if (open) {
			var first = side.querySelector( '.yx-close-btn' );
			if (first) {
				first.focus(); }
		} else if (menuBtn && mobile.matches) {
			menuBtn.focus();
		}
	}
	if (menuBtn) {
		menuBtn.addEventListener(
			'click',
			function () {
				setOpen( true ); }
		); }
	if (scrim) {
		scrim.addEventListener(
			'click',
			function () {
				setOpen( false ); }
		); }
	var closeBtn = side.querySelector( '.yx-close-btn' );
	if (closeBtn) {
		closeBtn.addEventListener(
			'click',
			function () {
				setOpen( false ); }
		); }
	mobile.addEventListener(
		'change',
		function () {
			setOpen( false ); }
	);

	var dockSearch = document.querySelector( '.yx-dock__search' );
	if (dockSearch && search) {
		dockSearch.addEventListener(
			'click',
			function () {
				setOpen( true );
				setTimeout(
					function () {
						search.focus(); },
					60
				);
			}
		);
	}

	document.addEventListener(
		'keydown',
		function (e) {
			if (e.key === 'Escape' && root.classList.contains( 'yx-open' )) {
				setOpen( false ); }
			// Ctrl/Cmd+K jumps to search: instant, no animation.
			if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K') && search) {
				e.preventDefault();
				// The search panel also lists quick actions; pages without it use the field in the menu.
				if (window.yxOverlay) {
					window.yxOverlay.open( 'search' );
					return; }
				if (mobile.matches) {
					setOpen( true ); }
				if (root.classList.contains( 'yx-rail' )) {
					root.classList.remove( 'yx-rail' ); }
				search.focus();
			}
		}
	);

	// Scroll reveal for elements with class yx-reveal (set in Elementor > Advanced > CSS classes).
	var items = document.querySelectorAll( '.yx-reveal' );
	if (items.length && 'IntersectionObserver' in window) {
		var io = new IntersectionObserver(
			function (entries) {
				entries.forEach(
					function (en) {
						if (en.isIntersecting) {
							en.target.classList.add( 'is-in' ); io.unobserve( en.target ); }
					}
				);
			},
			{ rootMargin: '0px 0px -10% 0px' }
		);
		items.forEach(
			function (el, i) {
				el.style.transitionDelay = Math.min( i % 4, 3 ) * 60 + 'ms';
				io.observe( el );
			}
		);
	} else {
		items.forEach(
			function (el) {
				el.classList.add( 'is-in' ); }
		);
	}
})();
