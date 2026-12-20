/* Yafgahoun contact assistant: scripted choices over real endpoints (archive search, request form, tracking). */
(function () {
	'use strict';
	var root = document.querySelector( '.yb' );
	if ( ! root) {
		return; }
	var fab   = root.querySelector( '.yb-fab' ), panel = root.querySelector( '.yb-panel' ), log = root.querySelector( '.yb-log' );
	var quick = root.querySelector( '.yb-quick' ), say = root.querySelector( '.yb-say' ), input = say.querySelector( 'input' );
	var api   = root.dataset.ask, started = false;

	var esc        = function (t) {
		var d = document.createElement( 'span' ); d.textContent = t; return d.innerHTML; };
	var scrollDown = function () {
		log.scrollTop = log.scrollHeight; };
	var bubble     = function (html, who) {
		var b       = document.createElement( 'div' );
		b.className = 'yb-msg yb-msg--' + (who || 'bot');
		b.innerHTML = html;
		log.appendChild( b );
		scrollDown();
		return b;
	};
	// A short "typing" beat before the assistant answers, so replies read as a conversation.
	var reply = function (html, then) {
		var t = bubble( '<span class="yb-dots"><i></i><i></i><i></i></span>' );
		setTimeout(
			function () {
				t.innerHTML = html; scrollDown(); if (then) {
					then( t ); } },
			420
		);
	};
	var chips = function (list) {
		quick.innerHTML = '';
		list.forEach(
			function (c) {
				var b  = document.createElement( 'button' );
				b.type = 'button'; b.className = 'yb-chip'; b.textContent = c[0];
				b.addEventListener(
					'click',
					function () {
						bubble( esc( c[0] ), 'me' ); quick.innerHTML = ''; c[1](); }
				);
				quick.appendChild( b );
			}
		);
	};

	var menu = function () {
		chips(
			[
			['اسأل عن مسألة', function () {
				reply( 'اكتب سؤالك بكلماتك، وسأبحث لك في أجوبة مكتب سماحة المرجع والدروس والكتب.' ); input.focus(); }],
			['سجّل في فعالية', function () {
				form( 'event' ); }],
			['قدّم طلباً', function () {
				form( '' ); }],
			['تابع طلبك', track],
			['تطوّع معنا', function () {
				form( 'volunteer' ); }]
			]
		);
	};

	var form = function (slug, topic) {
		var tpl = document.getElementById( 'yb-t-request' );
		reply(
			slug === 'event' ? 'املأ بياناتك وسنرسل لك تفاصيل الفعالية ورقماً لمتابعة تسجيلك.' : 'املأ الطلب وسيصلك رقم تتبع تتابع به الحالة.',
			function (b) {
				b.appendChild( tpl.content.cloneNode( true ) );
				var f    = b.querySelector( 'form' ), sel = f.querySelector( '[name="yf_service"]' ), lab = f.querySelector( '[data-msg-label]' );
				var sync = function () {
					var o = sel.options[sel.selectedIndex]; if (o && o.dataset.label) {
								lab.textContent = o.dataset.label; } };
				if (slug) {
					Array.prototype.forEach.call(
						sel.options,
						function (o) {
							if (o.dataset.slug === slug) {
								sel.value = o.value; } }
					); }
				sel.addEventListener( 'change', sync ); sync();
				if (topic) {
					f.querySelector( '[name="yf_msg"]' ).value = topic; }
				f.addEventListener(
					'submit',
					function () {
						f.querySelector( '.yb-send' ).textContent = 'جارٍ الإرسال…'; }
				);
				scrollDown();
				f.querySelector( '[name="yf_name"]' ).focus( { preventScroll: true } );
			}
		);
		chips( [['رجوع للقائمة', menu]] );
	};

	var track = function () {
		var tpl = document.getElementById( 'yb-t-track' );
		if ( ! tpl) {
			reply( 'صفحة متابعة الطلبات غير متاحة الآن.' ); menu(); return; }
		reply(
			'اكتب رقم التتبع ووسيلة التواصل التي كتبتها في الطلب.',
			function (b) {
				b.appendChild( tpl.content.cloneNode( true ) ); scrollDown(); }
		);
		chips( [['رجوع للقائمة', menu]] );
	};

	// Words appear a few at a time, like a reply being written; instant when motion is reduced.
	var reduce = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var stream = function (el, text, done) {
		if (reduce) {
			el.textContent = text; if (done) {
				done(); } return; }
		var words = text.split( ' ' ), i = 0;
		var step  = function () {
			i              = Math.min( words.length, i + 3 );
			el.textContent = words.slice( 0, i ).join( ' ' );
			scrollDown();
			if (i < words.length) {
				setTimeout( step, 45 ); } else if (done) {
				done(); }
		};
		step();
	};

	var ask = function (q) {
		bubble( esc( q ), 'me' );
		quick.innerHTML = '';
		var t           = bubble( '<span class="yb-dots"><i></i><i></i><i></i></span>' );
		fetch( api + (api.indexOf( '?' ) > -1 ? '&' : '?') + 'q=' + encodeURIComponent( q ) )
			.then(
				function (r) {
					return r.json(); }
			)
			.then(
				function (rows) {
					var after = function () {
						chips(
							[
							['أفادني الجواب', function () {
								reply( 'الحمد لله. اسأل متى شئت.' ); menu(); }],
							['أرسل سؤالي للّجنة', function () {
								form( 'ask', q ); }],
							['سؤال آخر', function () {
								reply( 'تفضّل، اكتب سؤالك.' ); input.focus(); }]
							]
						);
					};
					if ( ! rows.length) {
						t.innerHTML = 'لم أجد في الأرشيف ما يجيب عن سؤالك. لا أُجيب من عندي، لكن أستطيع إيصال سؤالك إلى لجنة الأسئلة والاستفتاءات وتصلك الإجابة برقم تتبع.';
						after();
						return;
					}
					var top     = rows[0];
					t.innerHTML = '<span class="yb-label">أقرب ' + esc( top.type ) + ' في الأرشيف</span>' +
					(top.question ? '<span class="yb-quote-q">' + esc( top.question.length > 140 ? top.question.slice( 0, 140 ) + '…' : top.question ) + '</span>' : '<b class="yb-quote-q">' + esc( top.title ) + '</b>') +
					'<blockquote class="yb-quote"></blockquote>';
					stream(
						t.querySelector( '.yb-quote' ),
						top.answer || top.text,
						function () {
							var more = '<a class="yb-src" href="' + esc( top.url ) + '">اقرأه كاملاً في مصدره</a>';
							if (rows.length > 1) {
								more += '<span class="yb-label">مواد قريبة</span>' + rows.slice( 1, 3 ).map(
									function (r) {
										return '<a class="yb-hit" href="' + esc( r.url ) + '"><em>' + esc( r.type ) + '</em><b>' + esc( r.title ) + '</b></a>';
									}
								).join( '' );
							}
							t.insertAdjacentHTML( 'beforeend', more + '<small class="yb-disclaim">نصّ منشور في الموقعين الرسميين، وليس فتوى جديدة.</small>' );
							scrollDown();
							after();
						}
					);
				}
			)
			.catch(
				function () {
					t.innerHTML = 'تعذّر البحث الآن. حاول بعد قليل.'; menu(); }
			);
	};

	var open  = function (flow, topic) {
		panel.hidden = false;
		fab.setAttribute( 'aria-expanded', 'true' );
		root.classList.add( 'is-open' );
		if ( ! started) {
			started = true;
			bubble( 'أهلاً بك في مؤسسة يفقهون. كيف أساعدك؟' );
			if ( ! flow) {
				menu(); }
		}
		if (flow === 'service') {
			form( topic ); }
		if (flow === 'event') {
			bubble( esc( 'أريد التسجيل في: ' + (topic || 'فعالية') ), 'me' ); form( 'event', topic ); }
		if ( ! flow) {
			input.focus( { preventScroll: true } ); }
	};
	var close = function () {
		panel.hidden = true;
		fab.setAttribute( 'aria-expanded', 'false' );
		root.classList.remove( 'is-open' );
		fab.focus();
	};

	// Any page can start a conversation: yxBot.ask('...').
	window.yxBot = { ask: function (q) {
		open( 'chat' ); ask( q ); } };

	fab.addEventListener(
		'click',
		function () {
			if (panel.hidden) {
				open(); } else {
				close(); } }
	);
	root.querySelector( '.yb-close' ).addEventListener( 'click', close );
	document.addEventListener(
		'keydown',
		function (e) {
			if (e.key === 'Escape' && ! panel.hidden) {
				close(); } }
	);
	say.addEventListener(
		'submit',
		function (e) {
			e.preventDefault();
			var q = input.value.trim();
			if (q.length < 2) {
				return; }
			input.value = '';
			ask( q );
		}
	);
	document.addEventListener(
		'click',
		function (e) {
			var b = e.target.closest( '[data-bot-open]' );
			if (b) {
				e.preventDefault(); open( b.dataset.botOpen, b.dataset.botTopic || '' ); }
		}
	);

	// Back from the request handler: show the result where the visitor left off.
	if (root.dataset.code) {
		open( 'result' );
		bubble( 'وصل طلبك. رقم التتبع:<strong class="yb-code" dir="ltr">' + esc( root.dataset.code ) + '</strong>احتفظ به مع وسيلة التواصل التي كتبتها لمتابعة الحالة.' );
		menu();
	} else if (root.dataset.err) {
		open( 'result' );
		bubble( 'تعذّر إرسال الطلب. تأكد من الحقول المطلوبة والموافقة، ثم حاول مرة أخرى بعد قليل.' );
		form( '' );
	}
}());

/* Live Q&A showcase and chat-from-anywhere: forms marked data-chat open the assistant with the typed question. */
(function () {
	'use strict';
	document.addEventListener(
		'submit',
		function (e) {
			var f     = e.target.closest && e.target.closest( 'form[data-chat]' );
			var field = f && f.querySelector( 'input[type="search"], input[type="text"]' );
			if ( ! field || ! window.yxBot || field.value.trim().length < 2) {
				return; }
			e.preventDefault();
			window.yxBot.ask( field.value.trim() );
			field.value = '';
			field.blur();
		},
		true
	);

	var reduce = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	document.querySelectorAll( '.yq[data-pairs]' ).forEach(
		function (box) {
			var pairs = JSON.parse( box.dataset.pairs || '[]' );
			if ( ! pairs.length) {
				return; }
			var stage = box.querySelector( '.yq-stage' ), me = box.querySelector( '.yq-msg--me' ), bot = box.querySelector( '.yq-msg--bot' );
			var qEl   = box.querySelector( '.yq-q' ), aEl = box.querySelector( '.yq-a' ), chEl = box.querySelector( '.yq-chapter' ), src = box.querySelector( '.yq-src' );
			var order = pairs.map(
				function (_, i) {
					return i; }
			).sort(
				function () {
						return Math.random() - 0.5; }
			);
			var k     = 0, timer = 0, visible = false, hovering = false;

			var type = function (el, text, perTick, ms, done) {
				if (reduce) {
					el.textContent = text; done(); return; }
				var i    = 0, unit = perTick === 'word' ? text.split( ' ' ) : Array.from( text );
				var join = perTick === 'word' ? ' ' : '';
				(function tick() {
					i              = Math.min( unit.length, i + (perTick === 'word' ? 2 : 2) );
					el.textContent = unit.slice( 0, i ).join( join );
					if (i < unit.length) {
						timer = setTimeout( tick, ms ); } else {
										done(); }
				})();
			};
			var wait = function (ms, fn) {
				timer = setTimeout(
					function next() {
					if (hovering || ! visible) {
						timer = setTimeout( next, 400 ); } else {
						fn(); } },
					ms
				); };
			var show = function () {
				var p = pairs[order[k++ % order.length]];
				stage.classList.remove( 'is-out' );
				me.classList.remove( 'is-in' ); bot.classList.remove( 'is-in', 'is-done' );
				qEl.textContent = ''; aEl.textContent = '';
				chEl.textContent = p.chapter; chEl.hidden = ! p.chapter;
				src.href = p.url;
				requestAnimationFrame(
					function () {
						me.classList.add( 'is-in' ); }
				);
				type(
					qEl,
					p.q,
					'char',
					22,
					function () {
						timer = setTimeout(
							function () {
								bot.classList.add( 'is-in', 'is-typing' );
								timer = setTimeout(
									function () {
										bot.classList.remove( 'is-typing' );
										type(
											aEl,
											p.a,
											'word',
											70,
											function () {
												bot.classList.add( 'is-done' );
												wait(
													5200,
													function () {
														stage.classList.add( 'is-out' ); timer = setTimeout(
															show,
															reduce ? 0 : 420
														); }
												);
											}
										);
									},
									reduce ? 0 : 900
								);
							},
							350
						);
					}
				);
			};
			box.addEventListener(
				'pointerenter',
				function () {
					hovering = true; }
			);
			box.addEventListener(
				'pointerleave',
				function () {
					hovering = false; }
			);
			new IntersectionObserver(
				function (en) {
					visible = en[0].isIntersecting;
					if (visible && ! k) {
						show(); }
				},
				{ threshold: 0.3 }
			).observe( box );
			src.addEventListener(
				'click',
				function () {
					clearTimeout( timer ); }
			);
		}
	);
})();

/* Discover: interest chips fill a mixed feed from the archive search. */
(function () {
	'use strict';
	var grid = document.querySelector( '.yd-grid' ), main = document.querySelector( 'main[data-ask]' );
	if ( ! grid || ! main) {
		return; }
	var label = document.querySelector( '.yd-feed__q' ), chips = document.querySelectorAll( '.yd-int' ), seq = 0;
	var esc   = function (s) {
		var d = document.createElement( 'div' ); d.textContent = s || ''; return d.innerHTML; };
	var load  = function (btn) {
		var q = btn.dataset.q, mine = ++seq, api = main.dataset.ask;
		chips.forEach(
			function (c) {
				c.setAttribute( 'aria-pressed', String( c === btn ) ); }
		);
		label.textContent = q;
		grid.classList.add( 'is-loading' );
		fetch( api + (api.indexOf( '?' ) > -1 ? '&' : '?') + 'q=' + encodeURIComponent( q ) )
			.then(
				function (r) {
					return r.json(); }
			)
			.then(
				function (rows) {
					if (mine !== seq) {
						return; }
					grid.classList.remove( 'is-loading' );
					grid.innerHTML = rows.length ? rows.map(
						function (r, i) {
							return '<li style="--i:' + i + '"><a href="' + esc( r.url ) + '">' +
							(r.img ? '<img src="' + esc( r.img ) + '" alt="" loading="lazy">' : '') +
							'<em>' + esc( r.type ) + '</em><strong>' + esc( r.title ) + '</strong><span>' + esc( r.text ) + '</span></a></li>';
						}
					).join( '' ) : '<li class="yd-empty">لا نتائج الآن. جرّب اهتماماً آخر.</li>';
				}
			)
			.catch(
				function () {
					grid.classList.remove( 'is-loading' ); }
			);
	};
	chips.forEach(
		function (c) {
			c.addEventListener(
				'click',
				function () {
						load( c ); }
			); }
	);
	if (chips[0]) {
		load( chips[0] ); }
})();
