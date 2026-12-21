/**
 * LU3G Chiusure — avviso fisso: una barra (o un riquadro nell'angolo) sempre visibile per tutto il periodo.
 *
 * Usa gli stessi dati di popup.js (che va caricato prima): qui si mostrano le chiusure con "Avviso fisso".
 * La barra occupa il suo posto nella pagina (.lu3g-chb-slot), quindi non copre niente; quando scorrendo uscirebbe dallo
 * schermo diventa fissa, sotto l'eventuale header fisso del tema e la barra di amministrazione, senza modificarli.
 *
 * Il file servito è bar.min.js (generato con bin/minify.sh); con SCRIPT_DEBUG si carica questo.
 */
( () => {
	'use strict';

	const doc = document;
	const W = window;
	const L = W.LU3GChiusure;
	if ( ! L ) {
		return;
	}
	const css = ( el ) => W.getComputedStyle( el );

	/** Header del sito, per la posizione "Sotto l'header": quello visibile più comune nei temi e nei page builder. */
	const header = () =>
		[ '.elementor-location-header', '#masthead', '.header-wrapper', '.site-header', '#site-header', '#header', 'header[role="banner"]', 'body > header', 'header' ]
			.map( ( s ) => doc.querySelector( s ) )
			.find( ( el ) => {
				if ( ! el || ! el.offsetHeight ) {
					return false;
				}
				// Dentro un contenitore con transform/filter una barra fissa non funziona: meglio in cima alla pagina.
				for ( let p = el.parentElement; p && p !== doc.body; p = p.parentElement ) {
					const c = css( p );
					if ( 'none' !== c.transform || 'none' !== c.filter ) {
						return false;
					}
				}
				return true;
			} );

	/** Spazio occupato in cima allo schermo da elementi fissi (barra di WordPress, header fisso del tema): { y, z-index }. */
	const fixedTop = () => {
		let y = 0;
		let z = 0;
		for ( let i = 0; i < 4; i++ ) {
			let next = 0;
			// Anche un po' più in basso: ci sono header fissi staccati dal bordo (fino a 60 px).
			const at = ( d ) => doc.elementsFromPoint( W.innerWidth / 2, y + d );
			at( 1 ).concat( at( 30 ), at( 60 ) ).some( ( el ) => {
				if ( el.closest( '.lu3g-ch,.lu3g-chb' ) ) {
					return false;
				}
				for ( ; el && el !== doc.body && el !== doc.documentElement; el = el.parentElement ) {
					const c = css( el );
					if ( /fixed|sticky/.test( c.position ) ) {
						const r = el.getBoundingClientRect();
						// Uno "sticky" conta solo quando è agganciato, non nella sua posizione naturale.
						const hooked = 'fixed' === c.position || Math.abs( r.top - parseFloat( c.top ) ) < 2;
						if ( hooked && r.top <= y + 60 && r.bottom > y + 2 && r.width > W.innerWidth / 2 && r.height < W.innerHeight * 0.45 ) {
							next = r.bottom;
							z = 'wpadminbar' === el.id ? 0 : parseInt( c.zIndex, 10 ) || 0;
							return true;
						}
					}
				}
				return false;
			} );
			if ( ! next ) {
				break;
			}
			y = next;
		}
		return { y, z };
	};

	/**
	 * Crea l'avviso. Con host (anteprima del pannello) lo mette dentro host.
	 *
	 * @param {Object}  D       Dati.
	 * @param {Object}  p       { c: chiusura, o: periodo, ph: fase }.
	 * @param {Element} host    Contenitore dell'anteprima.
	 * @param {Function} onClose Chiamata quando il visitatore chiude l'avviso.
	 */
	const bar = ( D, p, host, onClose ) => {
		const S = D.settings;
		const B = S.bar;
		const c = p.c;
		const o = p.o;
		const notice = 'notice' === p.ph;
		const vals = { inizio: o.fs, fine: o.fe, riapertura: o.fr, nome: c.name };
		const fill = ( s ) => String( s || '' ).replace( /\{(inizio|fine|riapertura|nome)\}/g, ( m, k ) => vals[ k ] );
		const make = ( tag, cls, text ) => {
			const el = doc.createElement( tag );
			el.className = cls;
			if ( text ) {
				el.textContent = text; // Mai HTML dai campi del pannello.
			}
			return el;
		};

		const slot = make( 'div', 'lu3g-chb-slot' );
		const root = make( 'div', 'lu3g-chb lu3g-chb--' + B.pos + ( host ? ' lu3g-chb--preview' : '' ) );
		const title = fill( notice ? c.nt : c.at );
		root.setAttribute( 'role', 'region' );
		root.setAttribute( 'aria-label', title );
		root.style.cssText = '--lu3g-bar-bg:' + B.bg + ';--lu3g-bar-text:' + B.text + ';--lu3g-radius:' + S.radius + 'px';

		const svg = D.icons[ c.icon ];
		if ( false !== S.icons && ( c.img || svg ) ) {
			const ic = make( 'span', 'lu3g-chb-icon' );
			ic.setAttribute( 'aria-hidden', 'true' );
			if ( c.img ) {
				const im = make( 'img', '' );
				im.src = c.img;
				im.alt = '';
				ic.appendChild( im );
			} else {
				ic.innerHTML = svg; // SVG del plugin.
			}
			root.appendChild( ic );
		}
		const txt = make( 'p', 'lu3g-chb-text' );
		txt.appendChild( make( 'strong', '', title ) );
		txt.appendChild( doc.createTextNode( ' ' ) );
		txt.appendChild( make( 'span', '', fill( notice ? c.nm : c.am ) ) );
		if ( S.ctaText && S.ctaUrl ) {
			const a = make( 'a', '', S.ctaText );
			a.href = S.ctaUrl;
			txt.appendChild( doc.createTextNode( ' ' ) );
			txt.appendChild( a );
		}
		root.appendChild( txt );

		let stop = () => {};
		if ( B.close ) {
			const x = make( 'button', 'lu3g-chb-x' );
			x.type = 'button';
			x.setAttribute( 'aria-label', D.i18n.close );
			x.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>';
			x.onclick = () => {
				stop();
				slot.remove();
				if ( onClose ) {
					onClose();
				}
			};
			root.appendChild( x );
		}
		slot.appendChild( root );
		if ( host ) {
			host.appendChild( slot );
			return slot;
		}

		const under = 'header' === B.pos && header();
		if ( under ) {
			under.after( slot );
		} else if ( 'bottom' === B.pos || 'corner' === B.pos ) {
			doc.body.appendChild( slot );
		} else {
			doc.body.prepend( slot );
		}

		const upper = 'top' === B.pos || 'header' === B.pos;
		let over = false; // Header fisso che sta sopra la pagina senza riservarsi spazio: non serve nemmeno il nostro.
		const place = () => {
			const h = root.offsetHeight;
			if ( ! upper ) {
				// In basso: lo spazio in fondo alla pagina evita di coprire il piè di pagina. Il riquadro non lo riserva.
				slot.style.height = 'fixed' === css( root ).position && root.offsetWidth >= doc.documentElement.clientWidth ? h + 'px' : '';
				return;
			}
			const { y, z } = fixedTop();
			const at = slot.getBoundingClientRect().top;
			if ( W.pageYOffset <= 0 ) {
				over = at < y - 2;
			}
			const stuck = at < y - 0.5;
			slot.style.height = over ? '0' : h + 'px';
			root.classList.toggle( 'is-stuck', stuck );
			root.style.top = stuck ? y + 'px' : '';
			root.style.zIndex = stuck && z > 1 ? z - 1 : ''; // Sotto l'header fisso: i suoi menu a tendina restano davanti.
		};
		let raf = 0;
		let end = 0;
		const ask = () => {
			raf = raf || W.requestAnimationFrame( () => {
				raf = 0;
				place();
			} );
			clearTimeout( end );
			end = setTimeout( place, 400 ); // Header che entrano o si riducono con un'animazione.
		};
		const on = [ 'scroll', 'resize', 'load' ];
		on.forEach( ( e ) => W.addEventListener( e, ask, { passive: true } ) );
		const later = setTimeout( place, 2500 ); // Font e header caricati in ritardo.
		stop = () => {
			on.forEach( ( e ) => W.removeEventListener( e, ask ) );
			clearTimeout( end );
			clearTimeout( later );
			W.cancelAnimationFrame( raf );
		};
		place();
		ask();
		return slot;
	};

	const run = () => {
		const el = doc.getElementById( 'lu3g-chiusure-data' );
		if ( ! el ) {
			return;
		}
		let D;
		try {
			D = JSON.parse( el.textContent );
		} catch ( e ) {
			return;
		}
		const p = L.pick( { closures: D.closures.filter( ( c ) => c.show && 'popup' !== c.show ) }, L.today( D ) );
		if ( ! p || ! L.device( D.settings ) ) {
			return;
		}
		const k = 'lu3g-chb-' + p.c.id + '-' + p.ph + '-' + p.o.s;
		try {
			if ( D.settings.bar.close && W.sessionStorage.getItem( k ) ) {
				return; // Chiuso dal visitatore in questa sessione.
			}
		} catch ( e ) {}
		bar( D, p, null, () => {
			try {
				W.sessionStorage.setItem( k, 1 );
			} catch ( e ) {}
		} );
	};

	L.bar = bar; // Per l'anteprima del pannello.

	if ( 'loading' === doc.readyState ) {
		doc.addEventListener( 'DOMContentLoaded', run );
	} else {
		run();
	}
} )();
