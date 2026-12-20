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

	// Branch toggles.
	side.addEventListener(
		'click',
		function (e) {
			var t = e.target.closest( '.yx-toggle' );
			if ( ! t) {
				return; }
			t.setAttribute( 'aria-expanded', t.getAttribute( 'aria-expanded' ) === 'true' ? 'false' : 'true' );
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
