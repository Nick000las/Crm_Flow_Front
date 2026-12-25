/* Kit de interface do Matiz para vídeo: funções que devolvem HTML. Veja UI.md. Ícones: Lucide (ISC). */
(function () {
  'use strict';

  const ICONES = {
    activity:
      '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    'arrow-down': '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'arrow-right-left':
      '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    'arrow-up': '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    'book-open-text':
      '<path d="M12 5v16"/><path d="M16 13h2"/><path d="M16 9h2"/><path d="M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z"/><path d="M6 13h2"/><path d="M6 9h2"/>',
    bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
    'bot-off':
      '<path d="M13.67 8H18a2 2 0 0 1 2 2v4.33"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M22 22 2 2"/><path d="M8 8H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 1.414-.586"/><path d="M9 13v2"/><path d="M9.67 4H12v2.33"/>',
    'briefcase-business':
      '<path d="M12 12h.01"/><path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M22 13a18.15 18.15 0 0 1-20 0"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
    'calendar-check':
      '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="m9 15 2 2 4-4"/>',
    'calendar-clock':
      '<path d="M16 14v2.2l1.6 1"/><path d="M16 2v3"/><path d="M21 7.338V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h2.338"/><path d="M3 9h5.859"/><path d="M8 2v3"/><circle cx="16" cy="16" r="6"/>',
    'calendar-days':
      '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>',
    'calendar-plus':
      '<path d="M16 18h6"/><path d="M16 2v3"/><path d="M19 15v6"/><path d="M21 11.5V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h8.3"/><path d="M3 9h18"/><path d="M8 2v3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    'check-check': '<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    'circle-question-mark':
      '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    combine:
      '<path d="M14 3a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1"/><path d="M19 3a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1"/><path d="m7 15 3 3"/><path d="m7 21 3-3H5a2 2 0 0 1-2-2v-2"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="3" width="7" height="7" rx="1"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    'corner-down-left': '<path d="M20 4v7a4 4 0 0 1-4 4H4"/><path d="m9 10-5 5 5 5"/>',
    download:
      '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    ellipsis:
      '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    'external-link':
      '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    'file-down':
      '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/>',
    flame:
      '<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/>',
    'folder-open':
      '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
    funnel:
      '<path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z"/>',
    'grip-vertical':
      '<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    inbox:
      '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    'layout-dashboard':
      '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    'link-2':
      '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/>',
    'loader-circle': '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'message-circle':
      '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>',
    'message-square':
      '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>',
    mic: '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
    paperclip:
      '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>',
    pause:
      '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
    pencil:
      '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    'pencil-line':
      '<path d="M13 21h8"/><path d="m15 5 4 4"/><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    phone:
      '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    quote:
      '<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>',
    'rotate-ccw-clock':
      '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
    'send-horizontal':
      '<path d="M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z"/><path d="M6 12h16"/>',
    'shield-check':
      '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    shuffle:
      '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',
    snowflake:
      '<path d="m10 20-1.25-2.5L6 18"/><path d="M10 4 8.75 6.5 6 6"/><path d="m14 20 1.25-2.5L18 18"/><path d="m14 4 1.25 2.5L18 6"/><path d="m17 21-3-6h-4"/><path d="m17 3-3 6 1.5 3"/><path d="M2 12h6.5L10 9"/><path d="m20 10-1.5 2 1.5 2"/><path d="M22 12h-6.5L14 15"/><path d="m4 10 1.5 2L4 14"/><path d="m7 21 3-6-1.5-3"/><path d="m7 3 3 6h4"/>',
    sparkles:
      '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
    'square-check-big':
      '<path d="M21 10.656V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12.344"/><path d="m9 11 3 3L22 4"/>',
    'square-kanban':
      '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 7v7"/><path d="M12 7v4"/><path d="M16 7v9"/>',
    'sticky-note':
      '<path d="M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z"/><path d="M15 3v5a1 1 0 0 0 1 1h5"/>',
    tags: '<path d="M13.172 2a2 2 0 0 1 1.414.586l6.71 6.71a2.4 2.4 0 0 1 0 3.408l-4.592 4.592a2.4 2.4 0 0 1-3.408 0l-6.71-6.71A2 2 0 0 1 6 9.172V3a1 1 0 0 1 1-1z"/><path d="M2 7v6.172a2 2 0 0 0 .586 1.414l6.71 6.71a2.4 2.4 0 0 0 3.191.193"/><circle cx="10.5" cy="6.5" r=".5" fill="currentColor"/>',
    'trash-2':
      '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    'trending-up': '<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',
    'triangle-alert':
      '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'undo-2':
      '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
    upload:
      '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    'user-check':
      '<path d="m16 11 2 2 4-4"/><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>',
    'user-x':
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" x2="22" y1="8" y2="13"/><line x1="22" x2="17" y1="8" y2="13"/>',
    'users-round':
      '<path d="M18 21a8 8 0 0 0-16 0"/><circle cx="10" cy="8" r="5"/><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"/>',
    'wand-sparkles':
      '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    zap: '<path d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"/>',
  };

  const esc = (v) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const junta = (lista, f) => (lista ?? []).map(f).join('');
  /** Número vira "R$ 8.900,00"; texto passa como veio. */
  const dinheiro = (v) => {
    if (typeof v !== 'number') {
      return esc(v);
    }

    const [i, d] = Math.abs(v).toFixed(2).split('.');

    return `${v < 0 ? '−' : ''}R$\u00a0${i.replace(/\B(?=(\d{3})+$)/g, '.')},${d}`;
  };
  const iniciais = (nome) => {
    const p = String(nome || '?')
      .trim()
      .split(/\s+/);

    return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
  };
  /** Extras de todo componente: `classe`, `id`, `largura`, `estilo`. */
  const X = (o) => (o.classe ? ' ' + esc(o.classe) : '');
  const A = (o) => {
    const e =
      (o.largura ? `width:${typeof o.largura === 'number' ? o.largura + 'px' : o.largura};` : '') +
      (o.estilo || '');

    return (o.id ? ` id="${esc(o.id)}"` : '') + (e ? ` style="${esc(e)}"` : '');
  };
  const I = (nome, px = 16, classe = '') =>
    `<svg class="ui-icone${classe ? ' ' + classe : ''}" width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONES[nome] || ''}</svg>`;

  const icone = (o = {}) => `<span class="ui${X(o)}"${A(o)}>${I(o.nome, o.tamanho || 16)}</span>`;

  /** Botão. tipo: primario | contorno | secundario | fantasma | ganhou | perdeu; tamanho: xs | sm | md | icone | icone-sm | icone-xs. */
  const botao = (o = {}) => {
    const t = o.tamanho || 'md';
    const p = o.px || { xs: 12, sm: 14, 'icone-xs': 12 }[t] || 16;

    return `<span class="ui ui-botao ui-botao--${o.tipo || 'primario'} ui-botao--${t}${o.estado ? ' ui-botao--' + o.estado : ''}${X(o)}"${A(o)}>${o.icone ? I(o.icone, p) : ''}${
      o.texto ? `<span class="ui-botao__texto">${esc(o.texto)}</span>` : ''
    }${o.iconeFim ? I(o.iconeFim, p) : ''}${o.tecla ? tecla({ texto: o.tecla }) : ''}</span>`;
  };
  const tecla = (o = {}) => `<span class="ui ui-tecla${X(o)}"${A(o)}>${esc(o.texto)}</span>`;
  /** Selo. tom: neutro | info | sucesso | aviso | perigo | contorno | primario | leve (contorno miúdo do cartão). */
  const selo = (o = {}) =>
    `<span class="ui ui-selo ui-selo--${o.tom || 'neutro'}${X(o)}"${A(o)}>${o.icone ? I(o.icone, 12) : ''}${esc(o.texto)}</span>`;
  /** Etiqueta de conversa. cor: azul | vermelho | verde | roxo | laranja. */
  const etiqueta = (o = {}) =>
    `<span class="ui ui-etiqueta ui-etiqueta--${o.cor || 'azul'}${o.pequena ? ' ui-etiqueta--pequena' : ''}${X(o)}"${A(o)}>${esc(o.texto)}</span>`;
  /** Avatar. tom: neutro (conversas) | azul (cartão da equipe) | menu (barra lateral). */
  const avatar = (o = {}) =>
    `<span class="ui ui-avatar ui-avatar--${o.tom || 'neutro'}${X(o)}"${A(o)}>${esc(o.iniciais || iniciais(o.nome))}</span>`;
  const caixa = (o = {}) =>
    `<span class="ui ui-caixa${o.marcada ? ' ui-caixa--marcada' : ''}${X(o)}"${A(o)}>${I('check', 14, 'ui-caixa__visto')}</span>`;
  const radio = (o = {}) =>
    `<span class="ui ui-radio${o.marcado ? ' ui-radio--marcado' : ''}${X(o)}"${A(o)}><span class="ui-radio__ponto"></span></span>`;
  const chave = (o = {}) =>
    `<span class="ui ui-chave${o.ligada ? ' ui-chave--ligada' : ''}${X(o)}"${A(o)}><span class="ui-chave__bola"></span></span>`;
  const barra = () => `<span class="ui-cursor-texto"></span>`;
  const MIUDO = { data: 'data', select: 'chevron-down' };
  /**
   * Campo com rótulo. estado: repouso | foco | erro. `cursor: true` mostra a barra de digitação.
   * tipo: texto | select | data | area; tamanho: md | sm.
   */
  const campo = (o = {}) => {
    const vazio = o.valor === undefined || o.valor === '' || o.valor === null;
    const cx = `<span class="ui-campo__caixa ui-campo__caixa--${o.tipo || 'texto'} ui-campo__caixa--${o.tamanho || 'md'}">${
      o.icone ? I(o.icone, 16, 'ui-campo__icone') : ''
    }<span class="ui-campo__texto">${
      vazio && !o.cursor ? '' : `<span class="ui-campo__valor">${esc(o.valor)}</span>`
    }${o.cursor ? barra() : ''}${
      vazio && o.dica ? `<span class="ui-campo__dica">${esc(o.dica)}</span>` : ''
    }</span>${o.tipo === 'select' ? I('chevron-down', 16, 'ui-campo__seta') : ''}${
      MIUDO[o.tipo] === 'data'
        ? `<svg class="ui-campo__calendario" width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M2.5 1.2h1.1V0h1.2v1.2h4.4V0h1.2v1.2h1.1c.6 0 1 .5 1 1v9.3c0 .6-.4 1-1 1h-9c-.6 0-1-.4-1-1V2.200c0-.5.4-1 1-1zm0 3.300v7h9v-7h-9z"/></svg>`
        : ''
    }</span>`;

    return `<span class="ui ui-campo${o.estado ? ' ui-campo--' + o.estado : ''}${X(o)}"${A(o)}>${
      o.rotulo
        ? `<span class="ui-campo__rotulo">${esc(o.rotulo)}${o.obrigatorio ? '<span class="ui-campo__obrigatorio">*</span>' : ''}</span>`
        : ''
    }${cx}${o.ajuda ? `<span class="ui-campo__ajuda">${esc(o.ajuda)}</span>` : ''}</span>`;
  };
  /** Aviso flutuante do sistema. */
  const aviso = (o = {}) =>
    `<div class="ui ui-aviso${X(o)}"${A(o)}>${I(
      'info',
      16,
      'ui-aviso__icone',
    )}<p class="ui-aviso__texto">${esc(o.texto ?? 'Rascunho aprovado e enviado.')}</p>${botao({
      tipo: 'fantasma',
      tamanho: 'icone-xs',
      icone: 'x',
      px: 14,
      classe: 'ui-aviso__fechar',
    })}</div>`;
  /** Cursor grande. tipo: seta | mao. A ponta fica no canto de cima, à esquerda (seta) e no dedo (mão). */
  const cursor = (o = {}) => {
    const t = o.tamanho || 48;

    return o.tipo === 'mao'
      ? `<svg class="ui ui-cursor ui-cursor--mao${X(o)}" width="${t}" height="${t}" viewBox="0 0 32 32"${A(o)}><path d="M12.200 4.400c-1.500 0-2.700 1.200-2.700 2.700v10.300l-1.600-1.700c-1.100-1.200-2.900-1.200-4-.2-1 1-1.100 2.600-.2 3.700l5.900 7.300c1.500 1.900 3.800 2.900 6.200 2.900h3.400c4.600 0 8.300-3.700 8.300-8.300v-5.400c0-1.500-1.200-2.700-2.700-2.700-.5 0-1 .1-1.400.4-.4-1-1.400-1.700-2.500-1.700-.6 0-1.100.2-1.600.5-.5-.8-1.400-1.400-2.400-1.400-.7 0-1.400.3-1.900.7V7.100c-.1-1.500-1.300-2.700-2.800-2.700z" fill="#fff" stroke="#0f1b33" stroke-width="1.800" stroke-linejoin="round"/><path d="M14.900 11.500v5.500M19.300 12.300V17M23.400 13.700V17" fill="none" stroke="#0f1b33" stroke-width="1.600" stroke-linecap="round"/></svg>`
      : `<svg class="ui ui-cursor ui-cursor--seta${X(o)}" width="${t}" height="${t}" viewBox="0 0 32 32"${A(o)}><path d="M4 2.500v22.700c0 .9 1.100 1.300 1.700.7l5.300-5.400 3.700 8.400c.2.500.8.700 1.300.5l3.200-1.400c.5-.2.700-.8.5-1.300l-3.700-8.300h7.600c.9 0 1.300-1.100.7-1.700L5.700 1.800C5.100 1.200 4 1.600 4 2.500z" fill="#0f1b33" stroke="#fff" stroke-width="1.800" stroke-linejoin="round"/></svg>`;
  };
  /** Moldura de diálogo do sistema. `rodape` e `conteudo` são HTML. */
  const dialogo = (o = {}) =>
    `<div class="ui ui-dialogo${X(o)}"${A(o)}><div class="ui-dialogo__cabeca"><h2 class="ui-dialogo__titulo">${esc(o.titulo)}</h2>${
      o.subtitulo ? `<p class="ui-dialogo__subtitulo">${esc(o.subtitulo)}</p>` : ''
    }</div><div class="ui-dialogo__corpo">${o.conteudo || ''}</div>${
      o.rodape ? `<div class="ui-dialogo__rodape">${o.rodape}</div>` : ''
    }${botao({
      tipo: 'fantasma',
      tamanho: 'icone-sm',
      icone: 'x',
      classe: 'ui-dialogo__fechar',
    })}</div>`;
  /** Moldura simples de janela para isolar um pedaço de tela. Não é do produto. */
  const janela = (o = {}) =>
    `<div class="ui ui-janela${X(o)}"${A(o)}><div class="ui-janela__barra"><span class="ui-janela__ponto"></span><span class="ui-janela__ponto"></span><span class="ui-janela__ponto"></span></div><div class="ui-janela__corpo">${o.conteudo || ''}</div></div>`;
  /** Moldura simples de celular: tela de 390 px. Não é do produto. */
  const celular = (o = {}) =>
    `<div class="ui ui-celular${X(o)}"${A(o)}><div class="ui-celular__tela" style="height:${o.altura || 780}px"><div class="ui-celular__conteudo">${o.conteudo || ''}</div></div><span class="ui-celular__camera"></span></div>`;

  /* ---------- 1 a 3: cartão, etapa e quadro ---------- */
  const linhaMiuda = (t) => (t ? `<p class="ui-cartao__contato">${esc(t)}</p>` : '');
  /** estado: repouso | sobre | arrastando | origem (buraco que fica na etapa) | destaque. */
  const cartao = (o = {}) => {
    const d = {
      nome: 'Helena Martins',
      descricao: 'Cadeiras ergonômicas para a recepção',
      email: 'helena@exemplo.com.br',
      telefone: '(11) 90000-0101',
      valor: 8900,
      responsavel: 'Camila Rocha',
      ...o,
    };

    return `<div class="ui ui-cartao${d.estado ? ' ui-cartao--' + d.estado : ''}${X(d)}"${A(d)}><div class="ui-cartao__cabeca"><p class="ui-cartao__nome">${esc(d.nome)}</p><span class="ui-cartao__acoes">${botao(
      { tipo: 'fantasma', tamanho: 'icone-sm', icone: 'grip-vertical', classe: 'ui-cartao__alca' },
    )}${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'arrow-right-left', classe: 'ui-cartao__mover' })}</span></div>${
      d.descricao ? `<p class="ui-cartao__descricao">${esc(d.descricao)}</p>` : ''
    }${linhaMiuda(d.email)}${linhaMiuda(d.telefone)}${
      d.valor !== undefined || d.responsavel
        ? `<div class="ui-cartao__dados">${
            d.valor !== undefined && d.valor !== null
              ? `<span class="ui-cartao__dado">Valor</span><span class="ui-cartao__valor">${dinheiro(d.valor)}</span>`
              : ''
          }${
            d.responsavel
              ? `<span class="ui-cartao__dado">Responsável</span><span class="ui-cartao__responsavel">${esc(d.responsavel)}</span>`
              : ''
          }</div>`
        : ''
    }${
      d.esfriando
        ? `<div class="ui-cartao__selos">${selo({ tom: 'leve', icone: 'snowflake', texto: `Esfriando há ${d.esfriando} ${d.esfriando === 1 ? 'dia' : 'dias'}`, classe: 'ui-cartao__esfriando' })}</div>`
        : ''
    }</div>`;
  };
  const EXEMPLO = {
    leonardo: {
      nome: 'Leonardo Assis',
      descricao: 'Carrinho e jogo de ferramentas',
      email: 'leonardo@exemplo.com.br',
      telefone: '(11) 90000-0190',
      valor: 7900,
      responsavel: '',
    },
    helena: {},
    marina: {
      nome: 'Marina Couto',
      descricao: '40 cadeiras para o segundo andar',
      email: 'marina@exemplo.com.br',
      telefone: '(11) 90000-0113',
      valor: 47600,
      responsavel: 'Bianca Prado',
    },
    marcelo: {
      nome: 'Marcelo Antunes',
      descricao: 'Elevador para o quarto box',
      email: 'marcelo@exemplo.com.br',
      telefone: '(11) 90000-0130',
      valor: 58700,
      responsavel: 'Rafael Nunes',
    },
    daniela: {
      nome: 'Daniela Furtado',
      descricao: 'Contrato mensal de papelaria',
      email: 'daniela@exemplo.com.br',
      telefone: '(11) 90000-0135',
      valor: 14400,
      responsavel: 'Bianca Prado',
    },
    ricardo: {
      nome: 'Ricardo Amaral',
      descricao: 'Uniformes e EPIs do centro de distribuição',
      email: 'ricardo@exemplo.com.br',
      telefone: '(11) 90000-0114',
      valor: 88400,
      responsavel: 'Camila Rocha',
    },
  };
  /** estado: repouso | destino (recebendo o cartão). Sem `cartoes`, mostra a etapa vazia. `altura` em px corta a lista. */
  const coluna = (o = {}) => {
    const d = {
      nome: 'Qualificação',
      contagem: 11,
      soma: 451000,
      cartoes: [EXEMPLO.marina, EXEMPLO.marcelo],
      adicionar: true,
      ...o,
    };
    const c = d.cartoes || [];

    return `<section class="ui ui-coluna${d.estado ? ' ui-coluna--' + d.estado : ''}${X(d)}"${A({ ...d, estilo: (d.altura ? `height:${d.altura}px;` : '') + (d.estilo || '') })}><header class="ui-coluna__cabeca"><div class="ui-coluna__linha"><h2 class="ui-coluna__nome">${esc(d.nome)}</h2><span class="ui-coluna__contagem">${esc(d.contagem ?? c.length)}</span></div>${
      d.soma ? `<p class="ui-coluna__soma">${dinheiro(d.soma)}</p>` : ''
    }</header><div class="ui-coluna__lista">${
      c.length
        ? junta(c, (x) => cartao({ largura: '100%', ...x }))
        : `<div class="ui-coluna__vazia">${d.estado === 'destino' ? 'Solte o negócio aqui' : 'Nenhum negócio nesta etapa.'}</div>`
    }</div>${
      d.adicionar
        ? botao({
            tipo: 'contorno',
            tamanho: 'sm',
            icone: 'plus',
            px: 16,
            texto: 'Adicionar',
            classe: 'ui-coluna__adicionar',
          })
        : ''
    }</section>`;
  };
  const quadro = (o = {}) => {
    const d = {
      altura: 728,
      colunas: [
        {
          nome: 'Novo contato',
          contagem: 10,
          soma: 136050,
          cartoes: [EXEMPLO.leonardo, EXEMPLO.helena],
        },
        {
          nome: 'Qualificação',
          contagem: 11,
          soma: 451000,
          cartoes: [EXEMPLO.marina, EXEMPLO.marcelo],
        },
        {
          nome: 'Proposta enviada',
          contagem: 9,
          soma: 327900,
          cartoes: [EXEMPLO.daniela, EXEMPLO.ricardo],
        },
      ],
      ...o,
    };

    return `<div class="ui ui-quadro${X(d)}"${A(d)}>${junta(d.colunas, (c) => coluna({ altura: d.altura, ...c }))}</div>`;
  };
  /** Faixas que aparecem durante o arraste. sobre: ganhou | perdeu. */
  const faixas = (o = {}) => {
    const f = (t, r, i) =>
      `<div class="ui-faixas__faixa ui-faixas__${t}${o.sobre === t ? ` ui-faixas__${t}--sobre` : ''}">${I(i, 18)}${r}</div>`;

    return `<div class="ui ui-faixas${X(o)}"${A(o)}>${f('ganhou', 'Ganhou', 'check')}${f('perdeu', 'Perdeu', 'x')}</div>`;
  };

  /* ---------- 4 e 5: etapas do funil e cor ---------- */
  const ETAPAS = [
    { nome: 'Novo contato', cor: '#3b82f6', chance: 10, dias: 3, negocios: 10 },
    { nome: 'Qualificação', cor: '#6366f1', chance: 40, dias: 5, negocios: 11 },
    { nome: 'Proposta enviada', cor: '#8b5cf6', chance: 60, dias: 7, negocios: 9 },
    { nome: 'Negociação', cor: '#f59e0b', chance: 75, dias: 7, negocios: 6 },
    { nome: 'Fechamento', cor: '#f97316', chance: 90, dias: 5, negocios: 4 },
  ];
  /** estado: renomeando | arrastando. `aberta` mostra o painel com nome, cor, chance e prazo. */
  const etapa = (o = {}) => {
    const d = { posicao: 1, ...ETAPAS[0], ...o };

    return `<div class="ui ui-etapa${d.estado ? ' ui-etapa--' + d.estado : ''}${X(d)}"${A(d)}><div class="ui-etapa__linha">${
      d.fixa
        ? ''
        : `<span class="ui-etapa__alca">${I('grip-vertical', 16)}</span><span class="ui-etapa__posicao">${esc(d.posicao)}</span>`
    }<span class="ui-etapa__cor" style="background-color:${esc(d.cor)}"></span><div class="ui-etapa__textos">${
      d.estado === 'renomeando'
        ? campo({
            valor: d.nome,
            cursor: d.cursor !== false,
            estado: 'foco',
            tamanho: 'sm',
            classe: 'ui-etapa__renomear',
          })
        : `<p class="ui-etapa__nome">${esc(d.nome)}</p>`
    }<p class="ui-etapa__regra">${
      d.fixa
        ? `Fixa no fim · ${d.chance}%`
        : `<span class="ui-etapa__chance">${d.chance}%</span> · <span class="ui-etapa__prazo">Esfria após ${d.dias} ${d.dias === 1 ? 'dia' : 'dias'}</span>`
    }</p></div><span class="ui-etapa__negocios">${d.negocios} negócios</span><span class="ui-etapa__acoes">${botao(
      { tipo: 'fantasma', tamanho: 'icone-sm', icone: 'pencil', classe: 'ui-etapa__editar' },
    )}${d.fixa ? '' : botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'ellipsis' })}</span></div>${d.aberta ? etapaPainel(d) : ''}</div>`;
  };
  /** Cor da etapa: quadrado do seletor, código e "Sem cor". */
  const corDaEtapa = (o = {}) => {
    const d = { cor: '#8b5cf6', ...o };

    return `<div class="ui ui-cor${d.estado ? ' ui-cor--' + d.estado : ''}${X(d)}"${A(d)}><span class="ui-campo__rotulo">Cor</span><div class="ui-cor__linha"><span class="ui-cor__amostra"><span class="ui-cor__tinta" style="background-color:${esc(d.cor)}"></span></span>${campo(
      { valor: String(d.cor).toUpperCase(), classe: 'ui-cor__codigo' },
    )}${botao({ tipo: 'fantasma', texto: 'Sem cor' })}</div></div>`;
  };
  const etapaPainel = (o = {}) => {
    const d = { ...ETAPAS[2], ...o };

    return `<div class="ui ui-etapa-painel">${campo({ rotulo: 'Nome da etapa', obrigatorio: true, valor: d.nome })}${corDaEtapa({ cor: d.cor })}${campo(
      {
        rotulo: 'Probabilidade (%)',
        valor: d.chance,
        ajuda: 'Usada na previsão de vendas quando o negócio não tem probabilidade própria.',
        classe: 'ui-etapa-painel__curto',
      },
    )}${campo({
      rotulo: 'Esfria após (dias)',
      valor: d.dias,
      ajuda: 'Esfria após: dias sem interação até o lead esfriar. Vazio = não esfria.',
      classe: 'ui-etapa-painel__curto',
    })}<div class="ui-etapa-painel__acoes">${botao({
      tipo: 'contorno',
      texto: 'Fechar edição',
    })}${botao({ texto: 'Salvar etapa', classe: 'ui-etapa-painel__salvar' })}</div></div>`;
  };
  const aba = (t, ativa) =>
    `<span class="ui-abas__aba${ativa ? ' ui-abas__aba--ativa' : ''}">${esc(t)}</span>`;
  const abas = (o = {}) =>
    `<div class="ui ui-abas${X(o)}"${A(o)}>${(o.itens || []).map((t, i) => aba(t, i === (o.ativa || 0))).join('')}</div>`;
  /** Editor das etapas. `soLista: true` devolve só a lista (cartão isolado). */
  const editorEtapas = (o = {}) => {
    const d = {
      funil: 'Vendas',
      etapas: ETAPAS,
      fixas: [
        { nome: 'Ganho', cor: '#16a34a', chance: 100, negocios: 39 },
        { nome: 'Perdido', cor: '#dc2626', chance: 0, negocios: 12 },
      ],
      ...o,
    };
    const lista = `<div class="ui-editor-etapas__lista">${d.etapas.map((e, i) => etapa({ posicao: i + 1, ...e })).join('')}</div>`;

    if (d.soLista) {
      return `<div class="ui ui-editor-etapas ui-editor-etapas--lista${X(d)}"${A({ largura: 622, ...d })}>${lista}</div>`;
    }

    return `<div class="ui ui-editor-etapas${X(d)}"${A({ largura: 671, ...d })}><div class="ui-editor-etapas__cabeca"><div class="ui-editor-etapas__linha"><h2 class="ui-editor-etapas__titulo">Funil ${esc(d.funil)}</h2>${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'ellipsis' })}</div><p class="ui-editor-etapas__sub">Etapas, automações e acesso do funil.</p></div>${abas(
      { itens: ['Etapas', 'Automações', 'Acesso'] },
    )}<p class="ui-editor-etapas__dica">Cada alteração é salva na hora. Arraste pelo puxador para reordenar; Ganho e Perdido ficam sempre no fim.</p>${d.entrada ? `<div class="ui-editor-etapas__entrada"><span class="ui-editor-etapas__chave">${chave({ ligada: d.entrada === 'ligada' })}Etapa Entrada</span><p class="ui-editor-etapas__dica">Negócios do assistente, do WhatsApp e de integrações chegam numa primeira etapa de triagem. O time aceita (vai para a próxima etapa) ou descarta (arquiva) cada um.</p></div>` : ''}<div class="ui-editor-etapas__secao"><div class="ui-editor-etapas__topo"><h3 class="ui-legenda">Etapas</h3>${botao(
      {
        tipo: 'contorno',
        tamanho: 'sm',
        icone: 'plus',
        texto: 'Adicionar etapa',
        classe: 'ui-editor-etapas__adicionar',
      },
    )}</div>${lista}</div><div class="ui-editor-etapas__secao"><h3 class="ui-legenda">Fim do funil (fixas)</h3><div class="ui-editor-etapas__fixas">${junta(d.fixas, (e) => etapa({ ...e, fixa: true }))}</div></div>${botao(
      { tipo: 'fantasma', tamanho: 'icone-sm', icone: 'x', classe: 'ui-editor-etapas__fechar' },
    )}</div>`;
  };

  /* ---------- 6: tarefas ---------- */
  /** estado: aberta | atrasada | feita. tipo: Ligação, Tarefa, Reunião, E-mail, WhatsApp… */
  const tarefa = (o = {}) => {
    const d = {
      tipo: 'Ligação',
      titulo: 'Confirmar a grade de tamanhos dos uniformes',
      quando: '11/02/2027',
      quem: 'Camila Rocha',
      estado: 'aberta',
      acoes: true,
      ...o,
    };
    const feita = d.estado === 'feita';
    const q = { aberta: '', atrasada: 'Atrasada · ', feita: 'Concluída em ' }[d.estado] || '';

    return `<div class="ui ui-tarefa ui-tarefa--${d.estado}${X(d)}"${A(d)}>${caixa({ marcada: feita, classe: 'ui-tarefa__caixa' })}<div class="ui-tarefa__textos"><div class="ui-tarefa__linha">${selo({ tom: 'tipo', texto: d.tipo, classe: 'ui-tarefa__tipo' })}<p class="ui-tarefa__titulo">${esc(d.titulo)}<span class="ui-tarefa__risco"></span></p></div>${
      d.notas ? `<p class="ui-tarefa__notas">${esc(d.notas)}</p>` : ''
    }<p class="ui-tarefa__quando"><span class="ui-tarefa__data">${q}${esc(d.quando)}</span>${d.quem ? `<span class="ui-tarefa__quem">· ${esc(d.quem)}</span>` : ''}</p></div>${
      d.acoes
        ? `<span class="ui-tarefa__acoes">${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'pencil' })}${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'trash-2' })}</span>`
        : ''
    }</div>`;
  };
  /** Lista de tarefas com o título da seção ("Em aberto"). */
  const tarefas = (o = {}) => {
    const d = {
      titulo: 'Em aberto',
      itens: [
        { estado: 'atrasada' },
        { tipo: 'Reunião', titulo: 'Fechar a condição de pagamento', quando: '16/02/2027' },
      ],
      ...o,
    };

    return `<div class="ui ui-tarefas${X(d)}"${A({ largura: 608, ...d })}><h3 class="ui-tarefas__titulo">${esc(d.titulo)}</h3><div class="ui-tarefas__lista">${junta(d.itens, tarefa)}</div></div>`;
  };
  const novaTarefa = (o = {}) => {
    const d = { tipo: 'Tarefa', titulo: '', notas: '', quando: '', ...o };

    return dialogo({
      titulo: 'Criar tarefa',
      subtitulo: 'O próximo passo com este lead.',
      classe: 'ui-nova-tarefa ' + (d.classe || ''),
      id: d.id,
      estilo: d.estilo,
      conteudo:
        campo({
          rotulo: 'Tipo',
          obrigatorio: true,
          tipo: 'select',
          valor: d.tipo,
          classe: 'ui-nova-tarefa__tipo',
        }) +
        campo({
          rotulo: 'Título',
          obrigatorio: true,
          valor: d.titulo,
          dica: 'Ex.: Ligar para apresentar a proposta',
          cursor: d.foco === 'titulo',
          estado: d.foco === 'titulo' ? 'foco' : '',
          classe: 'ui-nova-tarefa__titulo',
        }) +
        campo({ rotulo: 'Notas', tipo: 'area', valor: d.notas, classe: 'ui-nova-tarefa__notas' }) +
        `<div class="ui-nova-tarefa__quando">${campo({ rotulo: 'Agendada para', tipo: 'data', valor: d.quando || 'dd/mm/aaaa, --:--', classe: 'ui-nova-tarefa__data' })}<div class="ui-nova-tarefa__atalhos">${junta(['Hoje', 'Amanhã', 'Em 3 dias'], (t) => botao({ tipo: 'contorno', tamanho: 'xs', texto: t }))}</div></div>`,
      rodape:
        botao({ tipo: 'contorno', texto: 'Cancelar' }) +
        botao({ texto: 'Criar tarefa', classe: 'ui-nova-tarefa__criar' }),
    });
  };

  /* ---------- 7: Início ---------- */
  const PAINEIS = {
    atrasados: {
      titulo: 'Negócios atrasados',
      ic: 'calendar-clock',
      link: 'Ver todos',
      linhas: [
        { nome: 'Daniela Furtado', detalhe: 'Venceu há 9 dias · Proposta enviada', valor: 14400 },
        { nome: 'Leandro Vidal', detalhe: 'Venceu há 3 dias · Negociação', valor: 67800 },
        { nome: 'André Vasques', detalhe: 'Venceu há 2 dias · Fechamento', valor: 19800 },
      ],
    },
    esfriando: {
      titulo: 'Leads esfriando',
      ic: 'snowflake',
      link: 'Ver todos',
      linhas: [
        { nome: 'César Pinheiro', detalhe: 'Esfriando há 7 dias' },
        { nome: 'Carolina Duarte', detalhe: 'Esfriando há 5 dias' },
      ],
    },
    agenda: {
      titulo: 'Agenda de hoje',
      ic: 'calendar-days',
      link: 'Ver agenda',
      linhas: [
        { hora: '14:00', nome: 'Fernanda Rios', detalhe: 'Reunião comercial · Camila Rocha' },
        { hora: '15:30', nome: 'César Pinheiro', detalhe: 'Visita técnica · Rafael Nunes' },
      ],
    },
    conversas: {
      titulo: 'Conversas para atender',
      ic: 'inbox',
      link: 'Ver conversas',
      vazio: 'Nenhuma conversa esperando a equipe.',
    },
    funil: {
      titulo: 'Funil Vendas',
      ic: 'funnel',
      link: 'Abrir funil',
      barras: [
        ['Novo contato', 10],
        ['Qualificação', 11],
        ['Proposta enviada', 9],
        ['Negociação', 6],
        ['Fechamento', 4],
      ],
    },
  };
  /** Painel do Início. tipo: atrasados | esfriando | agenda | conversas | funil. */
  const painel = (o = {}) => {
    const d = { ...PAINEIS[o.tipo || 'atrasados'], ...o };
    const max = d.barras ? Math.max(...d.barras.map((b) => b[1])) : 0;

    return `<section class="ui ui-painel ui-painel--${o.tipo || 'atrasados'}${X(d)}"${A({ largura: 384, ...d })}><div class="ui-painel__cabeca"><h2 class="ui-painel__titulo">${I(d.ic, 16, 'ui-painel__icone')}${esc(d.titulo)}</h2>${botao(
      { tipo: 'fantasma', tamanho: 'sm', texto: d.link, iconeFim: 'arrow-right' },
    )}</div>${
      d.barras
        ? `<div class="ui-painel__barras">${junta(d.barras, ([n, q]) => `<div class="ui-painel__etapa"><span class="ui-painel__etapa-nome">${esc(n)}</span><span class="ui-painel__trilho"><span class="ui-painel__barra" style="width:${Math.round((q / max) * 100)}%"></span></span><span class="ui-painel__quanto">${q}</span></div>`)}</div>`
        : d.linhas
          ? junta(
              d.linhas,
              (l) =>
                `<div class="ui-painel__linha">${l.hora ? `<span class="ui-painel__hora">${esc(l.hora)}</span>` : ''}<span class="ui-painel__textos"><span class="ui-painel__nome">${esc(l.nome)}</span><span class="ui-painel__detalhe">${esc(l.detalhe)}</span></span>${l.valor !== undefined ? `<span class="ui-painel__valor">${dinheiro(l.valor)}</span>` : ''}</div>`,
            )
          : `<p class="ui-painel__vazio">${esc(d.vazio)}</p>`
    }</section>`;
  };
  /** Faixa com os números do dia. */
  const indicadores = (o = {}) => {
    const d = {
      itens: [
        { titulo: 'Esperando a equipe', numero: 0, detalhe: '0 conversas suas', ic: 'inbox' },
        {
          titulo: 'Negócios atrasados',
          numero: 3,
          detalhe: 'Data prevista já passou',
          ic: 'calendar-clock',
          alerta: true,
        },
        {
          titulo: 'Leads esfriando',
          numero: 2,
          detalhe: 'Sem contato há dias',
          ic: 'snowflake',
          alerta: true,
        },
        { titulo: 'Agenda de hoje', numero: 0, detalhe: '', ic: 'calendar-days' },
      ],
      ...o,
    };

    return `<div class="ui ui-indicadores${X(d)}"${A({ largura: d.itens.length * 285, ...d })}>${junta(d.itens, (i) => `<div class="ui-indicador"><span class="ui-indicador__textos"><span class="ui-indicador__titulo">${esc(i.titulo)}</span><span class="ui-indicador__numero">${esc(i.numero)}</span><span class="ui-indicador__detalhe">${esc(i.detalhe)}</span></span><span class="ui-indicador__icone${i.alerta ? ' ui-indicador__icone--alerta' : ''}">${I(i.ic, 16)}</span></div>`)}</div>`;
  };

  /* ---------- 8: histórico ---------- */
  const evento = (o = {}) =>
    `<div class="ui ui-evento${X(o)}"${A(o)}><p class="ui-evento__topo">${selo({ texto: o.tipo || 'Atividades', classe: 'ui-evento__tipo' })}<span class="ui-evento__data">${esc(o.data)}</span></p><p class="ui-evento__texto">${esc(o.texto)}</p></div>`;
  /** Linha do tempo da pessoa. Tipos reais: Conversas, Atividades, Agendamentos, Orçamentos, Formulários. */
  const historico = (o = {}) => {
    const d = {
      cabeca: true,
      itens: [
        {
          tipo: 'Agendamentos',
          data: '15/02/2027, 14:30',
          texto: 'Agendamento de Reunião comercial (aguardando confirmação)',
        },
        { tipo: 'Atividades', data: '10/02/2027, 15:35', texto: 'Retorno do Ricardo' },
        { tipo: 'Orçamentos', data: '05/02/2027, 10:40', texto: 'Orçamento nº 2 (enviado)' },
      ],
      ...o,
    };

    return `<section class="ui ui-historico${X(d)}"${A({ largura: 608, ...d })}>${d.cabeca ? `<div class="ui-historico__cabeca"><h3 class="ui-historico__titulo">Linha do tempo da pessoa</h3><p class="ui-historico__sub">Conversas, atividades, agendamentos, orçamentos e formulários, do mais recente ao mais antigo.</p></div>` : ''}<div class="ui-historico__lista">${junta(d.itens, evento)}</div></section>`;
  };
  /** Aba "Alterações": quem mudou o quê. mudancas: [campo, antes, depois]. */
  const alteracoes = (o = {}) => {
    const d = {
      itens: [
        {
          titulo: 'Camila Rocha alterou',
          data: '10/02/2027',
          mudancas: [['Etapa', 'Qualificação', 'Proposta enviada']],
        },
        {
          titulo: 'Camila Rocha alterou',
          data: '01/02/2027',
          mudancas: [['Etapa', 'Novo contato', 'Qualificação']],
        },
        {
          titulo: 'Camila Rocha alterou',
          data: '24/01/2027',
          mudancas: [['Data prevista de fechamento', '', '01/03/2027']],
        },
        { titulo: 'Criado por Camila Rocha', data: '15/01/2027' },
      ],
      ...o,
    };

    return `<div class="ui ui-alteracoes${X(d)}"${A({ largura: 608, ...d })}><span class="ui-alteracoes__fio"></span>${junta(d.itens, (i) => `<div class="ui-alteracao"><span class="ui-alteracao__ponto"></span><p class="ui-alteracao__titulo">${esc(i.titulo)}</p><p class="ui-alteracao__data">${esc(i.data)}</p>${junta(i.mudancas, ([c, a, b]) => `<p class="ui-alteracao__mudanca"><span class="ui-alteracao__campo">${esc(c)}:</span> <span class="ui-alteracao__antes${a ? '' : ' ui-alteracao__antes--vazio'}">${esc(a || 'vazio')}</span> → <span class="ui-alteracao__depois">${esc(b)}</span></p>`)}</div>`)}</div>`;
  };

  /* ---------- 9: orçamento ---------- */
  const SITUACAO = {
    rascunho: ['Rascunho', 'neutro'],
    enviado: ['Enviado', 'info'],
    aceito: ['Aceito', 'sucesso'],
    recusado: ['Recusado', 'perigo'],
  };
  const ACOES_ORC = {
    rascunho: [
      ['pencil', 'Editar'],
      ['send', 'Marcar como enviado'],
      ['copy', 'Nova versão'],
      ['file-down', 'Baixar PDF'],
    ],
    enviado: [
      ['check', 'Marcar aceito'],
      ['x', 'Marcar recusado'],
      ['copy', 'Nova versão'],
      ['file-down', 'Baixar PDF'],
    ],
    aceito: [
      ['copy', 'Nova versão'],
      ['file-down', 'Baixar PDF'],
    ],
  };

  void [{ ic: 'pencil' }, { ic: 'send' }, { ic: 'copy' }, { ic: 'file-down' }, { ic: 'check' }];

  /** Uma versão do orçamento. situacao: rascunho | enviado | aceito. itens: {nome, conta, valor}. */
  const orcamento = (o = {}) => {
    const d = {
      numero: 2,
      situacao: 'enviado',
      total: 88400,
      validade: '26/02/2027',
      autor: 'Camila Rocha',
      desconto: 5229,
      observacao: 'Pagamento em 30 e 60 dias. Troca de tamanho sem custo por 15 dias.',
      acoes: true,
      itens: [
        { nome: 'Kit EPI completo', conta: '210 × R$ 249,00 − 10%', valor: 47061 },
        { nome: 'Uniforme completo, calça e camisa', conta: '210 × R$ 189,00', valor: 39690 },
        { nome: 'Entrega em dois turnos', conta: '1 × R$ 1.649,00', valor: 1649 },
      ],
      ...o,
    };
    const [rotulo, tom] = SITUACAO[d.situacao] || SITUACAO.rascunho;

    return `<div class="ui ui-orcamento ui-orcamento--${esc(d.situacao)}${X(d)}"${A({ largura: 527, ...d })}><div class="ui-orcamento__topo"><div class="ui-orcamento__nome"><h4 class="ui-orcamento__titulo">Orçamento ${esc(d.numero)}</h4>${selo({ tom, texto: rotulo, classe: 'ui-orcamento__situacao' })}</div><p class="ui-orcamento__total">${dinheiro(d.total)}</p></div><p class="ui-orcamento__meta">Válido até ${esc(d.validade)} · criado por ${esc(d.autor)}${d.desconto ? ` · desconto total ${dinheiro(d.desconto)}` : ''}</p><div class="ui-orcamento__itens">${junta(
      d.itens,
      (i) =>
        `<div class="ui-orcamento__item"><span class="ui-orcamento__item-nome">${esc(i.nome)} <span class="ui-orcamento__conta">· ${esc(i.conta)}</span></span><span class="ui-orcamento__item-valor">${dinheiro(i.valor)}</span></div>`,
    )}</div>${d.observacao ? `<p class="ui-orcamento__obs">${esc(d.observacao)}</p>` : ''}${
      d.acoes
        ? `<div class="ui-orcamento__acoes">${junta(ACOES_ORC[d.situacao], ([i, t]) => botao({ tipo: 'contorno', tamanho: 'sm', icone: i, texto: t }))}${botao({ tipo: 'fantasma', tamanho: 'sm', icone: 'rotate-ccw-clock', texto: 'Histórico' })}${d.situacao === 'rascunho' ? botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'ellipsis' }) : ''}</div>`
        : ''
    }</div>`;
  };
  /** Seção "Orçamentos" do negócio, com as versões da mais nova para a mais antiga. */
  const orcamentos = (o = {}) => {
    const d = {
      versoes: [
        {},
        {
          numero: 1,
          total: 93629,
          desconto: 0,
          itens: [
            { nome: 'Kit EPI completo', conta: '210 × R$ 249,00', valor: 52290 },
            { nome: 'Uniforme completo, calça e camisa', conta: '210 × R$ 189,00', valor: 39690 },
            { nome: 'Entrega em dois turnos', conta: '1 × R$ 1.649,00', valor: 1649 },
          ],
        },
      ],
      ...o,
    };

    return `<section class="ui ui-orcamentos${X(d)}"${A({ largura: 527, ...d })}><div class="ui-orcamentos__topo"><h3 class="ui-orcamentos__titulo">Orçamentos</h3>${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'plus', texto: 'Novo orçamento', classe: 'ui-orcamentos__novo' })}</div>${junta(d.versoes, orcamento)}</section>`;
  };
  /** Aviso de teto. Não existe pedido de aprovação: o sistema só deixa salvar dentro do teto. */
  const avisoTeto = (o = {}) => {
    const d = { teto: 10, itens: 'Cadeira ergonômica Aurora Pro', ...o };

    return `<div class="ui ui-teto${X(d)}"${A({ largura: 630, ...d })}>${I('triangle-alert', 16, 'ui-teto__icone')}<div class="ui-teto__textos"><p class="ui-teto__titulo">Desconto acima do teto</p><p class="ui-teto__motivo">O desconto passa do teto de ${esc(d.teto)}% definido pelo dono (${esc(d.itens)}).</p><p class="ui-teto__saida">Reduza o desconto para poder salvar.</p></div></div>`;
  };
  const somaOrc = (d) => {
    const itens = d.itens.map((i) => ({
      desconto: 0,
      ...i,
      total: i.quantidade * i.preco * (1 - (i.desconto || 0) / 100),
    }));
    const bruto = itens.reduce((s, i) => s + i.quantidade * i.preco, 0);
    const total = itens.reduce((s, i) => s + i.total, 0) * (1 - (Number(d.desconto) || 0) / 100);

    return { itens, bruto, total };
  };
  const numeroBr = (n) => n.toFixed(2).replace('.', ',');
  /** Editor "Novo orçamento". Acima do teto o aviso aparece sozinho. busca: texto; achados: [{nome, preco}]. */
  const orcamentoEditor = (o = {}) => {
    const d = {
      itens: [{ nome: 'Cadeira ergonômica Aurora Pro', quantidade: 8, preco: 1189 }],
      desconto: '',
      teto: 10,
      validade: '26/02/2027',
      busca: '',
      achados: [],
      catalogo: true,
      observacoes: true,
      ...o,
    };
    const s = somaOrc(d);
    const acima = (Number(d.desconto) || 0) > d.teto;

    return `<div class="ui ui-orc-editor${acima ? ' ui-orc-editor--acima' : ''}${X(d)}"${A({ largura: 672, ...d })}><div class="ui-orc-editor__cabeca"><h2 class="ui-orc-editor__titulo">Novo orçamento</h2><p class="ui-orc-editor__sub">Escolha os itens e a validade.</p></div><div class="ui-orc-editor__corpo">${
      d.catalogo
        ? `<div class="ui-orc-editor__escolha"><div class="ui-orc-editor__catalogo">${campo({ rotulo: 'Buscar no catálogo', valor: d.busca, dica: 'Nome do produto ou serviço', cursor: d.foco === 'busca', estado: d.foco === 'busca' ? 'foco' : '', classe: 'ui-orc-editor__busca' })}${junta(d.achados, (a) => `<div class="ui-orc-editor__achado"><span class="ui-orc-editor__achado-nome">${esc(a.nome)}</span><span class="ui-orc-editor__achado-preco">${dinheiro(a.preco)}</span></div>`)}</div><div class="ui-orc-editor__avulso">${botao({ tipo: 'contorno', icone: 'plus', texto: 'Adicionar item avulso' })}</div></div>`
        : ''
    }${junta(
      s.itens,
      (i) =>
        `<div class="ui-orc-item"><div class="ui-orc-item__nome">${campo({ rotulo: 'Nome do item', obrigatorio: true, valor: i.nome, ajuda: 'Item do catálogo.', classe: 'ui-orc-item__campo' })}${botao({ tipo: 'fantasma', tamanho: 'icone', icone: 'trash-2', classe: 'ui-orc-item__tirar' })}</div><div class="ui-orc-item__numeros">${campo(
          {
            rotulo: 'Quantidade',
            obrigatorio: true,
            valor: i.quantidade,
            cursor: d.foco === 'quantidade',
            estado: d.foco === 'quantidade' ? 'foco' : '',
            classe: 'ui-orc-item__quantidade',
          },
        )}${campo({ rotulo: 'Preço unitário (R$)', obrigatorio: true, valor: numeroBr(i.preco), classe: 'ui-orc-item__preco' })}${campo({ rotulo: 'Desconto (%)', valor: i.desconto || '', dica: '0', classe: 'ui-orc-item__desconto' })}<div class="ui-orc-item__total"><span class="ui-orc-item__rotulo">Total do item</span><p class="ui-orc-item__valor">${dinheiro(i.total)}</p></div></div>${
          acima
            ? `<p class="ui-orc-item__aviso">Este desconto passa do teto de ${esc(d.teto)}%.</p>`
            : ''
        }</div>`,
    )}<div class="ui-orc-editor__dupla">${campo({
      rotulo: 'Desconto geral (%)',
      valor: d.desconto,
      dica: '0',
      cursor: d.foco === 'desconto',
      estado: d.foco === 'desconto' ? 'foco' : '',
      classe: 'ui-orc-editor__desconto',
    })}${campo({ rotulo: 'Válido até', obrigatorio: true, tipo: 'data', valor: d.validade, classe: 'ui-orc-editor__validade' })}</div>${
      d.observacoes
        ? campo({
            rotulo: 'Observações',
            tipo: 'area',
            valor: typeof d.observacoes === 'string' ? d.observacoes : '',
            ajuda: `${typeof d.observacoes === 'string' ? d.observacoes.length : 0}/500 caracteres`,
          })
        : ''
    }<p class="ui-orc-editor__teto">Teto de desconto definido pelo dono: <strong class="ui-orc-editor__teto-valor">${esc(d.teto)}%</strong>.</p>${
      acima
        ? avisoTeto({ teto: d.teto, itens: d.itens.map((i) => i.nome).join(', '), largura: '100%' })
        : ''
    }</div><div class="ui-orc-editor__rodape"><div class="ui-orc-editor__contas"><p class="ui-orc-editor__conta"><span class="ui-orc-editor__legenda">Subtotal</span><span class="ui-orc-editor__subtotal">${dinheiro(s.bruto)}</span></p>${
      s.bruto - s.total > 0.004
        ? `<p class="ui-orc-editor__conta"><span class="ui-orc-editor__legenda">Descontos</span><span class="ui-orc-editor__descontos">− ${dinheiro(s.bruto - s.total)}</span></p>`
        : ''
    }<p class="ui-orc-editor__final"><span class="ui-orc-editor__legenda">Total (prévia)</span><span class="ui-orc-editor__total">${dinheiro(s.total)}</span></p></div><div class="ui-orc-editor__acoes">${botao({ tipo: 'contorno', texto: 'Cancelar' })}${botao({ texto: 'Criar orçamento', classe: 'ui-orc-editor__criar' })}</div></div>${botao(
      { tipo: 'fantasma', tamanho: 'icone-sm', icone: 'x', classe: 'ui-dialogo__fechar' },
    )}</div>`;
  };

  /* ---------- 10: motivo da perda ---------- */
  const motivoPerda = (o = {}) => {
    const d = {
      nome: 'Helena Martins',
      escolhido: -1,
      motivos: [
        'Preço acima do orçamento',
        'Fechou com o concorrente',
        'Parou de responder',
        'Adiou a compra',
        'Não temos o produto',
        'Outro',
      ],
      ...o,
    };

    return dialogo({
      titulo: 'Por que perdeu?',
      subtitulo: `"${d.nome}" vai para Perdido. Escolha o motivo e confirme.`,
      classe: 'ui-motivo ' + (d.classe || ''),
      id: d.id,
      estilo: d.estilo,
      conteudo: `<div class="ui-motivo__lista"><p class="ui-motivo__legenda">Motivo da perda</p>${d.motivos.map((m, i) => `<div class="ui-motivo__opcao${i === d.escolhido ? ' ui-motivo__opcao--escolhida' : ''}">${radio({ marcado: i === d.escolhido })}${esc(m)}</div>`).join('')}</div>`,
      rodape:
        botao({ tipo: 'contorno', texto: 'Cancelar' }) +
        botao({ texto: 'Confirmar', classe: 'ui-motivo__confirmar' }),
    });
  };

  /* ---------- 11: previsão de vendas ---------- */
  const previsaoNumeros = (o = {}) => {
    const d = {
      realizado: 792860,
      provavel: 707290,
      tudo: 1197950,
      vendidos: 27,
      abertos: 33,
      ...o,
    };
    const n = (c, r, v, t) =>
      `<div class="ui-previsao__numero ui-previsao__${c}"><span class="ui-previsao__rotulo"><span class="ui-previsao__marca"></span>${r}</span><span class="ui-previsao__valor">${dinheiro(v)}</span><span class="ui-previsao__detalhe">${t}</span></div>`;

    return `<div class="ui ui-previsao${d.empilhado ? ' ui-previsao--empilhado' : ''}${X(d)}"${A({ largura: d.empilhado ? 380 : 1126, ...d })}>${n('realizado', 'Realizado', d.realizado, `${d.vendidos} negócios no período`)}${n('provavel', 'Valor provável', d.provavel, `${d.abertos} negócios em aberto, pela chance de cada um`)}${n('tudo', 'Se tudo fechar', d.tudo, 'Valor cheio dos negócios em aberto')}</div>`;
  };
  const passoDoEixo = (max) => {
    const b = max / 4;
    const p = 10 ** Math.floor(Math.log10(b));

    return Math.ceil(b / p / 0.5) * 0.5 * p;
  };
  const eixo = (v) =>
    v >= 1e6
      ? `R$ ${String(+(v / 1e6).toFixed(1)).replace('.', ',')} mi`
      : v
        ? `R$ ${Math.round(v / 1000)} mil`
        : 'R$ 0';
  const grade = (L, topo, base, teto) =>
    [0, 1, 2, 3, 4]
      .map((i) => {
        const y = base - ((base - topo) * i) / 4;

        return `<line class="ui-grafico__guia" x1="78" x2="${L - 8}" y1="${y}" y2="${y}"/><text class="ui-grafico__eixo" x="70" y="${y}" dy="0.355em" text-anchor="end">${eixo((teto * i) / 4)}</text>`;
      })
      .join('');
  const legenda = (itens) =>
    `<div class="ui-grafico__legenda">${junta(itens, ([t, c]) => `<span class="ui-grafico__chave"><span class="ui-grafico__cor ui-grafico__cor--${c}"></span>${t}</span>`)}</div>`;
  /** Barras empilhadas por mês. meses: {mes, realizado, provavel, tudo, atual}; `tudo` é o traço. */
  const previsaoGrafico = (o = {}) => {
    const d = {
      largura: 1126,
      altura: 288,
      legenda: true,
      meses: [
        { mes: 'nov/26', realizado: 180330 },
        { mes: 'dez/26', realizado: 188170 },
        { mes: 'jan/27', realizado: 200910 },
        { mes: 'fev/27', realizado: 223450, provavel: 190423, tudo: 437150, atual: true },
        { mes: 'mar/27', provavel: 367725, tudo: 610350 },
        { mes: 'abr/27', provavel: 82280, tudo: 242900 },
        { mes: 'mar/27', provavel: 66860, tudo: 131000 },
      ],
      ...o,
    };
    const L = d.largura;
    const topo = 12;
    const base = d.altura - 30;
    const teto =
      d.teto ||
      passoDoEixo(
        Math.max(
          ...d.meses.map((m) => Math.max(m.tudo || 0, (m.realizado || 0) + (m.provavel || 0))),
        ),
      ) * 4;
    const faixa = (L - 86) / d.meses.length;
    const bl = Math.min(36, faixa * 0.8);
    const y = (v) => base - (v / teto) * (base - topo);
    const corpo = d.meses.map((m, i) => {
      const cx = 78 + faixa * (i + 0.5);
      const r = m.realizado || 0;
      const p = m.provavel || 0;
      const t = m.tudo || r + p;

      return `${m.atual ? `<rect class="ui-grafico__atual" x="${78 + faixa * i}" y="${topo}" width="${faixa}" height="${base - topo}"/>` : ''}<g class="ui-grafico__mes" data-mes="${esc(m.mes)}">${r ? `<rect class="ui-grafico__barra ui-grafico__barra--realizado" x="${cx - bl / 2}" y="${y(r)}" width="${bl}" height="${base - y(r)}"/>` : ''}${p ? `<rect class="ui-grafico__barra ui-grafico__barra--provavel" x="${cx - bl / 2}" y="${y(r + p)}" width="${bl}" height="${y(r) - y(r + p)}"/>` : ''}<line class="ui-grafico__traco" x1="${cx - 9}" x2="${cx + 9}" y1="${y(t)}" y2="${y(t)}"/></g><text class="ui-grafico__eixo" x="${cx}" y="${base + 8}" dy="0.71em" text-anchor="middle">${esc(m.mes)}</text>`;
    });
    const fundo = corpo
      .map((c) => (c.match(/^<rect class="ui-grafico__atual"[^>]*>/) || [''])[0])
      .join('');

    return `<div class="ui ui-grafico ui-grafico--previsao${X(d)}"${A(d)}><svg class="ui-grafico__tela" width="${L}" height="${d.altura}" viewBox="0 0 ${L} ${d.altura}">${fundo}${grade(L, topo, base, teto)}${corpo.map((c) => c.replace(/^<rect class="ui-grafico__atual"[^>]*>/, '')).join('')}</svg>${
      d.legenda
        ? legenda([
            ['Realizado', 'realizado'],
            ['Valor provável', 'provavel'],
            ['Se tudo fechar', 'tudo'],
            ['Mês atual', 'atual'],
          ])
        : ''
    }</div>`;
  };
  /** Acerto da previsão: porcentagem grande e a leitura em texto. */
  const acerto = (o = {}) => {
    const d = {
      porcento: 96,
      situacao: 'Dentro do esperado',
      faixa: 'Entre 80% e 120% do previsto.',
      texto:
        'Em novembro, na primeira semana, a previsão era de R$ 209.281,25; realizou R$ 200.910,00 (96%).',
      ...o,
    };

    return `<section class="ui ui-acerto${X(d)}"${A({ largura: 1126, ...d })}><p class="ui-acerto__numero">${esc(d.porcento)}%</p><div class="ui-acerto__textos"><p class="ui-acerto__situacao">${selo({ tom: d.tom || 'sucesso', texto: d.situacao })}${esc(d.faixa)}</p><p class="ui-acerto__leitura">${esc(d.texto)}</p><p class="ui-acerto__nota">O acerto da previsão é o realizado dividido pelo previsto. O previsto é a previsão salva na primeira segunda-feira do mês e não muda depois.</p></div></section>`;
  };
  /** Previsto x realizado. meses: {mes, previsto, realizado}. A porcentagem é calculada. */
  const acertoGrafico = (o = {}) => {
    const d = {
      largura: 1126,
      altura: 320,
      legenda: true,
      meses: [
        { mes: 'ago/26' },
        { mes: 'set/26', previsto: 218845, realizado: 155380 },
        { mes: 'out/26', previsto: 127305, realizado: 150220 },
        { mes: 'nov/26', previsto: 214680, realizado: 180330 },
        { mes: 'dez/26', previsto: 172630, realizado: 188170 },
        { mes: 'jan/27', previsto: 209281, realizado: 200910 },
      ],
      ...o,
    };
    const L = d.largura;
    const topo = 36;
    const base = d.altura - 30;
    const teto =
      d.teto ||
      passoDoEixo(Math.max(...d.meses.map((m) => Math.max(m.previsto || 0, m.realizado || 0)))) * 4;
    const faixa = (L - 86) / d.meses.length;
    const bl = Math.min(28, faixa * 0.38);
    const y = (v) => base - (v / teto) * (base - topo);
    const corpo = junta(d.meses, (m) => {
      const i = d.meses.indexOf(m);
      const cx = 78 + faixa * (i + 0.5);
      const tem = m.previsto && m.realizado;
      const pc = tem ? Math.round((m.realizado / m.previsto) * 100) : 0;
      const b = (v, x, c) =>
        `<rect class="ui-grafico__barra ui-grafico__barra--${c}" x="${x}" y="${y(v)}" width="${bl}" height="${base - y(v)}"/>`;

      return `<g class="ui-grafico__mes" data-mes="${esc(m.mes)}">${tem ? `${b(m.previsto, cx - bl - 0.55, 'provavel')}${b(m.realizado, cx + 1.45, 'realizado')}<text class="ui-grafico__porcento${pc < 80 || pc > 120 ? ' ui-grafico__porcento--fora' : ''}" x="${cx}" y="${y(Math.max(m.previsto, m.realizado)) - 6}" text-anchor="middle">${pc}%</text>` : `<text class="ui-grafico__sem" x="${cx}" y="${base - 16}" text-anchor="middle">Sem dados<tspan x="${cx}" dy="10">ainda</tspan></text>`}</g><text class="ui-grafico__eixo" x="${cx}" y="${base + 8}" dy="0.71em" text-anchor="middle">${esc(m.mes)}</text>`;
    });

    return `<div class="ui ui-grafico ui-grafico--acerto${X(d)}"${A(d)}><svg class="ui-grafico__tela" width="${L}" height="${d.altura}" viewBox="0 0 ${L} ${d.altura}">${grade(L, topo, base, teto)}${corpo}</svg>${
      d.legenda
        ? legenda([
            ['Previsto', 'provavel'],
            ['Realizado', 'realizado'],
          ])
        : ''
    }</div>`;
  };

  /* ---------- 12: busca rápida ---------- */
  /** Busca do Ctrl K. Acha páginas, módulos e ações (não busca pessoas). grupos: {titulo, itens:{nome, modulo, ic}}. */
  const busca = (o = {}) => {
    const d = {
      texto: 'prev',
      cursor: true,
      ativo: 0,
      grupos: [
        {
          titulo: 'Navegação',
          itens: [{ nome: 'Previsão de vendas', modulo: 'CRM', ic: 'trending-up' }],
        },
      ],
      ...o,
    };

    void [
      { ic: 'plus' },
      { ic: 'square-kanban' },
      { ic: 'upload' },
      { ic: 'clock' },
      { ic: 'activity' },
      { ic: 'users-round' },
      { ic: 'briefcase-business' },
      { ic: 'calendar-days' },
    ];

    let n = -1;

    return `<div class="ui ui-busca${X(d)}"${A({ largura: 576, ...d })}><div class="ui-busca__campo">${I('search', 16, 'ui-busca__lupa')}<span class="ui-busca__texto">${d.texto ? `<span class="ui-busca__valor">${esc(d.texto)}</span>` : ''}${d.cursor ? barra() : ''}${d.texto ? '' : '<span class="ui-busca__dica">Ir para página, módulo ou ação…</span>'}</span>${d.texto ? `<span class="ui-busca__limpar">${I('x', 14)}</span>` : ''}${tecla({ texto: 'Esc' })}</div><div class="ui-busca__lista">${junta(
      d.grupos,
      (g) =>
        `<div class="ui-busca__grupo"><p class="ui-busca__titulo">${esc(g.titulo)}</p>${junta(
          g.itens,
          (i) => {
            n += 1;

            const at = n === d.ativo;

            return `<div class="ui-busca__item${at ? ' ui-busca__item--ativo' : ''}"><span class="ui-busca__achado"><span class="ui-busca__icone">${I(i.ic || 'arrow-right', 14)}</span><span class="ui-busca__nomes"><span class="ui-busca__nome">${esc(i.nome)}</span><span class="ui-busca__modulo">${esc(i.modulo)}</span></span></span>${at ? I('corner-down-left', 14, 'ui-busca__enter') : ''}</div>`;
          },
        )}</div>`,
    )}</div><div class="ui-busca__rodape"><span class="ui-busca__teclas"><span class="ui-busca__tecla">${tecla({ texto: '↑' })}${tecla({ texto: '↓' })}navegar</span><span class="ui-busca__tecla">${tecla({ texto: '↵' })}abrir</span></span><span class="ui-busca__tecla ui-busca__tecla--fim">${tecla({ texto: '?' })}atalhos</span></div></div>`;
  };

  /* ---------- 22 a 24: conversa e bot ---------- */
  const TIQUE = {
    pendente: 'clock',
    enviado: 'check',
    entregue: 'check-check',
    lido: 'check-check',
  };

  void [{ ic: 'clock' }, { ic: 'check' }, { ic: 'check-check' }];

  /** Mensagem. de: cliente | equipe | bot. tique: pendente | enviado | entregue | lido. `fonte` mostra "Ver fonte". */
  const bolha = (o = {}) => {
    const d = {
      de: 'cliente',
      texto: 'Oi! Sobre as 40 cadeiras do segundo andar, elas vêm montadas?',
      hora: '20:08',
      ...o,
    };
    const sai = d.de !== 'cliente';
    const t = d.tique || (sai ? 'lido' : '');

    return `<div class="ui ui-bolha ui-bolha--${sai ? 'sai' : 'entra'}${X(d)}"${A(d)}><div class="ui-bolha__caixa">${sai ? `<p class="ui-bolha__autor">${esc(d.autor || (d.de === 'bot' ? 'Lia' : 'Camila Rocha'))}</p>` : ''}<p class="ui-bolha__texto">${esc(d.texto)}</p><div class="ui-bolha__pe">${d.fonte ? botao({ tipo: 'fantasma', tamanho: 'xs', icone: 'quote', texto: 'Ver fonte', classe: 'ui-bolha__fonte' }) : ''}<span class="ui-bolha__hora">${esc(d.hora)}</span>${t ? I(TIQUE[t], 14, `ui-bolha__tique ui-bolha__tique--${t}`) : ''}</div></div></div>`;
  };
  /** Linha de acontecimento no meio da conversa. ic: shuffle | hand | user-check. */
  const acontecimento = (o = {}) => {
    const d = {
      ic: 'shuffle',
      texto: 'Atribuída automaticamente a Bianca Prado',
      detalhe: 'Responsável pelo cliente',
      hora: '20:08',
      ...o,
    };

    void [{ ic: 'bot-off' }, { ic: 'bot' }, { ic: 'hand' }, { ic: 'user-check' }];

    return `<div class="ui ui-acontecimento${X(d)}"${A(d)}>${I(d.ic, 14)}<span class="ui-acontecimento__texto">${esc(d.texto)}${d.detalhe ? `: <span class="ui-acontecimento__detalhe">${esc(d.detalhe)}</span>` : ''}</span><span class="ui-acontecimento__hora">${esc(d.hora)}</span></div>`;
  };
  const dia = (o = {}) =>
    `<div class="ui ui-dia${X(o)}"${A(o)}><span class="ui-dia__nome">${esc(o.texto || 'Hoje')}</span></div>`;
  const RESPOSTAS = [
    {
      atalho: 'entrega',
      titulo: 'Confirmar a entrega',
      texto: 'Sua entrega está confirmada. Alguém pode receber no local entre 8h e 12h?',
    },
    {
      atalho: 'obrigado',
      titulo: 'Encerramento',
      texto:
        'Obrigado pela compra, {{primeiro_nome}}! Qualquer coisa, é só responder esta mensagem.',
    },
    {
      atalho: 'ola',
      titulo: 'Boas-vindas',
      texto:
        'Oi, {{primeiro_nome}}! Aqui é {{atendente}}, da Aurora Distribuidora. Como posso ajudar?',
    },
    {
      atalho: 'orcamento',
      titulo: 'Orçamento enviado',
      texto:
        '{{primeiro_nome}}, acabei de enviar o orçamento. Ele vale por 10 dias. Posso reservar os itens para você?',
    },
  ];
  /** Menu aberto pela "/" no campo. */
  const respostasRapidas = (o = {}) => {
    const d = { itens: RESPOSTAS, ativo: 0, ...o };

    return `<div class="ui ui-respostas${X(d)}"${A({ largura: 584, ...d })}><div class="ui-respostas__lista">${d.itens.map((r, i) => `<div class="ui-resposta${i === d.ativo ? ' ui-resposta--ativa' : ''}"><span class="ui-resposta__topo">${I('zap', 14, 'ui-resposta__icone')}<span class="ui-resposta__atalho">/${esc(r.atalho)}</span><span class="ui-resposta__titulo">${esc(r.titulo)}</span></span><span class="ui-resposta__texto">${esc(r.texto)}</span></div>`).join('')}</div></div>`;
  };
  /** Campo de resposta. texto + cursor. `simples` esconde a linha do assistente e a dica. */
  const compositor = (o = {}) => {
    const d = { texto: '', ate: 'amanhã, 20:09', ...o };

    return `<div class="ui ui-compositor${d.foco ? ' ui-compositor--foco' : ''}${X(d)}"${A({ largura: 584, ...d })}><div class="ui-compositor__linha">${
      d.simples
        ? ''
        : junta(['paperclip', 'mic', 'folder-open'], (i) =>
            botao({ tipo: 'fantasma', tamanho: 'icone', icone: i }),
          ) +
          botao({
            tipo: 'fantasma',
            tamanho: 'sm',
            icone: 'sticky-note',
            texto: 'Nota interna',
            classe: 'ui-compositor__nota',
          })
    }<span class="ui-compositor__campo"><span class="ui-compositor__texto">${esc(d.texto)}</span>${d.foco ? barra() : ''}${d.texto ? '' : '<span class="ui-compositor__dica">Escreva uma resposta…</span>'}</span>${botao({ icone: 'send-horizontal', texto: 'Enviar', estado: d.texto ? '' : 'desligado', classe: 'ui-compositor__enviar' })}</div>${
      d.simples
        ? ''
        : `<div class="ui-compositor__ajuda">${botao({ tipo: 'contorno', tamanho: 'xs', icone: 'sparkles', texto: 'Sugerir resposta', estado: d.texto ? 'desligado' : '' })}${botao({ tipo: 'contorno', tamanho: 'xs', icone: 'wand-sparkles', texto: 'Melhorar texto', estado: d.texto ? '' : 'desligado' })}${botao({ tipo: 'contorno', tamanho: 'xs', icone: 'book-open-text', texto: 'Consultar a base' })}</div><p class="ui-compositor__prazo">Resposta livre até ${esc(d.ate)}. Ctrl + Enter envia. Anexe, arraste ou cole uma imagem, áudio ou PDF. Digite / para usar uma resposta rápida.</p>`
    }</div>`;
  };

  void [{ ic: 'paperclip' }, { ic: 'mic' }, { ic: 'folder-open' }];

  /** Rascunho do bot esperando a equipe. estado: '' | editando. */
  const rascunhoBot = (o = {}) => {
    const d = {
      texto:
        'Dá, sim. A gente divide a entrega e cada etapa leva 5 dias úteis a partir da confirmação. Qual a melhor data para receber as 20 primeiras?',
      teclas: true,
      ...o,
    };
    const k = (t) => (d.teclas ? t : '');

    return `<div class="ui ui-rascunho${X(d)}"${A({ largura: 584, ...d })}><div class="ui-rascunho__topo"><h3 class="ui-rascunho__titulo">${I('bot', 16, 'ui-rascunho__icone')}Rascunho do bot</h3>${selo({ tom: 'contorno', texto: 'Aguardando aprovação', classe: 'ui-rascunho__selo' })}</div><p class="ui-rascunho__texto">${esc(d.texto)}</p><div class="ui-rascunho__acoes">${botao(
      {
        tamanho: 'sm',
        icone: 'check',
        texto: 'Aprovar',
        tecla: k('A'),
        classe: 'ui-rascunho__aprovar',
      },
    )}${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'pencil', texto: 'Editar', tecla: k('E'), classe: 'ui-rascunho__editar' })}${botao({ tipo: 'fantasma', tamanho: 'sm', icone: 'hand', texto: 'Assumir', tecla: k('U'), classe: 'ui-rascunho__assumir' })}</div><p class="ui-rascunho__nota">Revise antes de enviar. Não há prazo: a resposta espera até alguém decidir.</p></div>`;
  };
  /** Ação sugerida pelo bot (mover etapa…): Aprovar ou Rejeitar. */
  const sugestaoBot = (o = {}) => {
    const d = { texto: 'Mover o negócio para a etapa "Fechamento"', ...o };

    return `<div class="ui ui-sugestao${X(d)}"${A({ largura: 584, ...d })}><div class="ui-sugestao__cabeca"><h3 class="ui-sugestao__titulo">O bot sugeriu uma ação</h3><p class="ui-sugestao__sub">Nada acontece até você aprovar. Se rejeitar, diga o motivo: isso ajuda a acertar.</p></div><div class="ui-sugestao__linha"><p class="ui-sugestao__texto">${esc(d.texto)}</p>${botao({ tamanho: 'sm', icone: 'check', texto: 'Aprovar', classe: 'ui-sugestao__aprovar' })}${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'x', texto: 'Rejeitar', classe: 'ui-sugestao__rejeitar' })}</div></div>`;
  };
  /** Conversa inteira. itens: {dia}, {acontecimento:{}}, {nota:{}}, ou dados de bolha. rodape: 'compositor' | 'rascunho' | 'respostas' | ''. */
  const conversa = (o = {}) => {
    const d = {
      nome: 'Marina Couto',
      telefone: '+55 (11) 90000-0113',
      canal: 'WhatsApp da Aurora',
      responsavel: 'Bianca Prado',
      etiquetas: [{ texto: 'Orçamento', cor: 'azul' }],
      bot: 'ativo',
      rodape: 'rascunho',
      compositor: {},
      itens: [
        { dia: 'Hoje' },
        { acontecimento: {} },
        {},
        {
          de: 'bot',
          fonte: true,
          texto: 'Vêm, sim: a montagem no local já está inclusa na Cadeira ergonômica Aurora Pro.',
        },
        {
          texto: 'Boa. E dá para receber em duas etapas? 20 agora e 20 no mês que vem',
          hora: '20:09',
        },
      ],
      ...o,
    };
    const calado = d.bot === 'calado';

    return `<section class="ui ui-conversa${X(d)}"${A({ largura: 608, ...d })}><header class="ui-conversa__cabeca"><div class="ui-conversa__quem"><h2 class="ui-conversa__nome">${esc(d.nome)}</h2><p class="ui-conversa__meta">${esc(d.telefone)} · ${esc(d.canal)} · Responsável: ${esc(d.responsavel)}</p></div>${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'arrow-right-left', texto: 'Transferir', classe: 'ui-conversa__transferir' })}${botao({ tipo: 'contorno', tamanho: 'sm', texto: 'Aberta', iconeFim: 'chevron-down' })}</header>${
      d.etiquetas?.length
        ? `<div class="ui-conversa__etiquetas">${I('tags', 14, 'ui-conversa__icone')}${junta(d.etiquetas, etiqueta)}</div>`
        : ''
    }${
      d.bot
        ? `<div class="ui-conversa__bot">${I(calado ? 'bot-off' : 'bot', 16, calado ? 'ui-conversa__calado' : 'ui-conversa__ativo')}<p class="ui-conversa__bot-texto">${calado ? 'Bot calado: uma pessoa respondeu nesta conversa' : 'Bot ativo: redige rascunhos para a equipe aprovar'}</p>${calado ? botao({ tipo: 'contorno', tamanho: 'xs', icone: 'undo-2', texto: 'Devolver ao bot' }) : ''}${botao({ tipo: 'fantasma', tamanho: 'xs', icone: 'pause', texto: 'Pausar bot', iconeFim: 'chevron-down' })}<p class="ui-conversa__responde">${calado ? 'Quem responde: a equipe · uma pessoa da equipe já respondeu nesta conversa' : 'Quem responde: o bot · ele escreve e a equipe aprova antes de sair'}</p></div>`
        : ''
    }<div class="ui-conversa__mensagens">${junta(d.itens, (i) =>
      i.dia
        ? dia({ texto: i.dia })
        : i.acontecimento
          ? acontecimento(i.acontecimento)
          : i.nota
            ? notaDaConversa(i.nota)
            : bolha(i),
    )}</div>${
      d.rodape === 'rascunho'
        ? `<div class="ui-conversa__aprovar">${rascunhoBot({ largura: '100%', ...(d.rascunho || {}) })}</div>`
        : ''
    }${
      d.rodape
        ? `<div class="ui-conversa__responder">${d.rodape === 'respostas' ? respostasRapidas({ largura: '100%', ...(d.respostas || {}) }) : ''}${compositor({ largura: '100%', ...d.compositor })}</div>`
        : ''
    }</section>`;
  };
  /** Conversa na lista do atendimento. */
  const conversaNaLista = (o = {}) => {
    const d = {
      nome: 'Helena Martins',
      hora: '20:07',
      previa: 'Perfeito, fico no aguardo',
      situacao: 'Esperando a equipe',
      tomSituacao: 'aviso',
      etiquetas: [
        { texto: 'Orçamento', cor: 'azul' },
        { texto: 'Prioridade', cor: 'vermelho' },
      ],
      etapa: 'Novo contato',
      valor: 8900,
      naoLida: true,
      ...o,
    };

    return `<div class="ui ui-linha-conversa${d.naoLida ? ' ui-linha-conversa--nova' : ''}${d.ativa ? ' ui-linha-conversa--ativa' : ''}${X(d)}"${A({ largura: 303, ...d })}>${avatar({ nome: d.nome, classe: 'ui-linha-conversa__avatar' })}<div class="ui-linha-conversa__textos"><span class="ui-linha-conversa__topo"><span class="ui-linha-conversa__nome">${esc(d.nome)}</span><span class="ui-linha-conversa__hora">${esc(d.hora)}${d.naoLida ? '<span class="ui-linha-conversa__ponto"></span>' : ''}</span></span><span class="ui-linha-conversa__previa">${esc(d.previa)}</span>${
      d.situacao
        ? `<span class="ui-linha-conversa__selos">${selo({ tom: d.tomSituacao, texto: d.situacao, classe: 'ui-linha-conversa__situacao' })}</span>`
        : ''
    }<span class="ui-linha-conversa__etiquetas">${junta(d.etiquetas, (e) => etiqueta({ ...e, pequena: true }))}</span>${
      d.etapa
        ? `<span class="ui-linha-conversa__etapa">${`<span class="ui ui-selo ui-selo--contorno">Etapa: ${esc(d.etapa)}${I('chevron-down', 12)}</span>`}<span class="ui-linha-conversa__valor">${dinheiro(d.valor)}</span></span>`
        : ''
    }</div></div>`;
  };

  /* ---------- 13: importação de planilha ---------- */
  void [
    { ic: 'user-check' },
    { ic: 'user-x' },
    { ic: 'flame' },
    { ic: 'arrow-right' },
    { ic: 'shield-check' },
    { ic: 'layout-dashboard' },
  ];

  /** Passos do assistente. atual: 1 Arquivo, 2 Mapear, 3 Revisar, 4 Processar. */
  const passosImportacao = (o = {}) => {
    const d = { atual: 2, ...o };

    return `<div class="ui ui-passos${X(d)}"${A({ largura: 780, ...d })}>${[
      'Arquivo',
      'Mapear',
      'Revisar',
      'Processar',
    ]
      .map((n, i) => {
        const e = i + 1 < d.atual ? 'feito' : i + 1 === d.atual ? 'atual' : 'depois';

        return `<span class="ui-passo ui-passo--${e}${i ? ' ui-passo--segue' : ''}">${i ? '<span class="ui-passo__traco"></span>' : ''}<span class="ui-passo__numero">${e === 'feito' ? I('check', 14) : i + 1}</span>${n}</span>`;
      })
      .join('')}</div>`;
  };
  const linhaTabela = (celulas, classe = '') =>
    `<div class="ui-tabela__linha${classe}">${celulas}</div>`;
  /** Associar colunas da planilha aos campos do CRM. colunas: {nome, campo, amostras:[3]}; campo vazio = "Não importar". */
  const importarMapear = (o = {}) => {
    const d = {
      arquivo: 'clientes.xlsx',
      linhas: 48,
      destaque: -1,
      colunas: [
        { nome: 'Nome', campo: 'Nome', amostras: ['Aline Prates', 'Bruno Sales', 'Célia Ramos'] },
        {
          nome: 'Celular',
          campo: 'Telefone',
          amostras: ['(11) 90000-0141', '(11) 90000-0142', '(11) 90000-0143'],
        },
        {
          nome: 'Empresa',
          campo: 'Empresa',
          amostras: ['Mercado Prates', 'Sales Móveis', 'Ramos Festas'],
        },
        { nome: 'Fax', campo: '', amostras: ['não tem', '—', '—'] },
      ],
      ...o,
    };
    const c = (t, w, x = '') =>
      `<span class="ui-tabela__celula${x}" style="width:${w}%">${t}</span>`;

    return `<div class="ui ui-mapear${X(d)}"${A({ largura: 780, ...d })}><p class="ui-mapear__arquivo"><span class="ui-mapear__nome">${esc(d.arquivo)}</span> · <span class="ui-mapear__linhas">${esc(d.linhas)}</span> linhas</p><div class="ui-tabela"><div class="ui-tabela__titulos">${c('Coluna da planilha', 25.71)}${c('Campo do CRM', 37.14)}${c('Amostras', 37.14)}</div>${d.colunas
      .map((k, i) =>
        linhaTabela(
          c(`<span class="ui-mapear__coluna">${esc(k.nome)}</span>`, 25.71) +
            c(
              campo({
                tipo: 'select',
                valor: k.campo || 'Não importar',
                estado: d.destaque === i ? 'foco' : '',
                classe: 'ui-mapear__campo' + (k.campo ? '' : ' ui-mapear__campo--vazio'),
              }),
              37.14,
            ) +
            c(
              `<span class="ui-mapear__amostras">${junta(k.amostras, (a) => `<span class="ui-mapear__amostra">${esc(a)}</span>`)}</span>`,
              37.14,
            ),
          ' ui-mapear__linha',
        ),
      )
      .join('')}</div></div>`;
  };
  /** Passo 3: quantas linhas valem e quais têm problema. erros: {linha, coluna, motivo}. */
  const importarRevisar = (o = {}) => {
    const d = {
      validas: 46,
      total: 48,
      erros: [
        { linha: 17, coluna: 'Status', motivo: '"ligar" não é uma opção de "Etapa"' },
        { linha: 32, coluna: 'Status', motivo: '"ok" não é uma opção de "Etapa"' },
      ],
      ...o,
    };

    return `<div class="ui ui-revisar${X(d)}"${A({ largura: 780, ...d })}><p class="ui-revisar__resumo"><span class="ui-revisar__validas">${esc(d.validas)}</span> válidas de <span class="ui-revisar__total">${esc(d.total)}</span> linhas</p>${
      d.erros.length
        ? `<div class="ui-revisar__erros"><div class="ui-revisar__topo"><h2 class="ui-revisar__titulo">Linhas com problema <span class="ui-revisar__quantas">(${d.erros.length})</span></h2>${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'download', texto: 'Baixar relatório (CSV)' })}</div><div class="ui-tabela"><div class="ui-tabela__titulos"><span class="ui-revisar__linha">Linha</span><span class="ui-revisar__coluna">Coluna</span><span class="ui-revisar__motivo">Motivo</span></div>${junta(
            d.erros,
            (e) =>
              linhaTabela(
                `<span class="ui-revisar__linha">${esc(e.linha)}</span><span class="ui-revisar__coluna">${esc(e.coluna)}</span><span class="ui-revisar__motivo">${esc(e.motivo)}</span>`,
                ' ui-revisar__erro',
              ),
          )}</div></div><p class="ui-revisar__nota">Ao confirmar, só as linhas válidas são importadas.</p>`
        : ''
    }<div class="ui-revisar__acoes">${botao({ tipo: 'contorno', texto: 'Voltar ao mapeamento' })}${botao({ texto: 'Confirmar importação', classe: 'ui-revisar__confirmar' })}</div></div>`;
  };
  /** Passo 4: andamento e resultado. feitas === total encerra e mostra "Ver leads". */
  const importarResultado = (o = {}) => {
    const d = { feitas: 48, total: 48, criadas: 44, atualizadas: 2, ignoradas: 0, erros: 2, ...o };
    const pc = Math.round((d.feitas / d.total) * 100);
    const fim = d.feitas >= d.total;

    return `<div class="ui ui-resultado${X(d)}"${A({ largura: 780, ...d })}><p class="ui-resultado__texto">${fim ? 'Importação concluída.' : 'Importando… pode sair desta tela: o processamento continua e o link acompanha.'}</p><div class="ui-resultado__andamento"><div class="ui-resultado__trilho"><div class="ui-resultado__barra" style="width:${pc}%"></div></div><p class="ui-resultado__linhas">${esc(d.feitas)} / ${esc(d.total)} linhas · ${pc}%</p></div><div class="ui-resultado__numeros">${junta(
      [
        ['Criadas', d.criadas],
        ['Atualizadas', d.atualizadas],
        ['Ignoradas', d.ignoradas],
        ['Com erro', d.erros],
      ],
      ([r, v]) =>
        `<div class="ui-resultado__numero"><span class="ui-resultado__rotulo">${r}</span><span class="ui-resultado__valor">${esc(v)}</span></div>`,
    )}</div><div class="ui-resultado__acoes">${fim ? botao({ texto: 'Ver leads', classe: 'ui-resultado__ver' }) : ''}${botao({ tipo: 'contorno', texto: 'Nova importação' })}</div></div>`;
  };

  /* ---------- 14 e 18: páginas públicas (390 px) ---------- */
  const publica = (d, classe, dentro) =>
    `<div class="ui ui-publica ${classe}${X(d)}"${A({ largura: 358, ...d })}>${dentro}</div>`;
  const publicaFim = (d, classe, ic, titulo, dentro) =>
    publica(
      d,
      classe,
      `<div class="ui-publica__fim">${I(ic, 24, 'ui-publica__icone')}<h1 class="ui-publica__titulo-fim">${titulo}</h1>${dentro}</div>`,
    );

  void [{ ic: 'circle-check' }, { ic: 'calendar-check' }];

  /** Formulário respondido pelo cliente, com o nome dele. campos: {rotulo, valor, obrigatorio, tipo}. */
  const formularioPublico = (o = {}) => {
    const d = {
      nome: 'Thiago',
      titulo: 'Qualificação de cliente',
      prazo: '13/03/2027',
      texto: 'Leva dois minutos e ajuda a preparar um orçamento do tamanho certo para você.',
      preenchidos: 3,
      obrigatorios: 5,
      secoes: [
        {
          titulo: 'Sobre você',
          campos: [
            { rotulo: 'Nome', valor: 'Thiago Moura', obrigatorio: true },
            { rotulo: 'Cargo', valor: 'Engenheiro' },
            { rotulo: 'E-mail', valor: 'thiago@exemplo.com.br' },
          ],
        },
        {
          titulo: 'Sobre a empresa',
          campos: [
            { rotulo: 'Empresa', valor: 'Moura Engenharia', obrigatorio: true },
            { rotulo: 'Segmento', valor: 'Construção', obrigatorio: true, tipo: 'select' },
            { rotulo: 'Número de funcionários', valor: '85' },
          ],
        },
      ],
      opcoes: null,
      enviar: true,
      ...o,
    };

    if (d.enviado) {
      return publicaFim(
        d,
        'ui-formulario ui-formulario--enviado',
        'circle-check',
        'Respostas enviadas',
        '<p class="ui-publica__texto-fim">Obrigado. Recebemos suas respostas, e este link não abre mais.</p>',
      );
    }

    return publica(
      d,
      'ui-formulario',
      `<div class="ui-publica__cabeca"><p class="ui-publica__quem">Olá, <span class="ui-publica__nome">${esc(d.nome)}</span></p><h1 class="ui-publica__titulo">${esc(d.titulo)}</h1><p class="ui-publica__prazo">Responda até ${esc(d.prazo)}</p></div><p class="ui-publica__texto">${esc(d.texto)}</p><p class="ui-formulario__contagem">Campos obrigatórios preenchidos: <span class="ui-formulario__feitos">${esc(d.preenchidos)}</span> de ${esc(d.obrigatorios)}</p>${junta(
        d.secoes,
        (s) =>
          `<div class="ui-publica__secao"><p class="ui-publica__legenda">${esc(s.titulo)}</p>${junta(s.campos, campo)}${s.opcoes ? `<div class="ui-formulario__opcoes"><p class="ui-formulario__pergunta">${esc(s.pergunta)}<span class="ui-campo__obrigatorio">*</span></p>${junta(s.opcoes, (k) => `<span class="ui-formulario__opcao">${caixa({ marcada: k.marcada })}${esc(k.texto)}</span>`)}</div>` : ''}</div>`,
      )}${d.enviar ? botao({ texto: 'Enviar respostas', classe: 'ui-publica__enviar' }) : ''}`,
    );
  };
  /** Página pública de agendamento. etapa: servico | horario | escolhido | confirmado. */
  const agendaPublica = (o = {}) => {
    const d = {
      empresa: 'Aurora Distribuidora',
      etapa: 'horario',
      servicos: [
        ['Demonstração de produto', '45 min'],
        ['Reunião comercial', '1 h'],
        ['Visita técnica', '1 h 30 min'],
      ],
      servico: 2,
      semana: '11/02 a 17/02',
      dias: ['Segunda, 15/02', 'Terça, 16/02', 'Quarta, 17/02'],
      dia: 0,
      diaTitulo: 'Segunda-feira, 15/02',
      horas: [
        ['08:00', 'Rafael Nunes'],
        ['13:00', 'Rafael Nunes'],
        ['14:30', 'Rafael Nunes'],
        ['16:00', 'Camila Rocha'],
        ['16:00', 'Rafael Nunes'],
      ],
      hora: 1,
      dados: true,
      nome: '',
      telefone: '',
      aceite: false,
      ...o,
    };
    const [h, q] = d.horas[d.hora] || ['', ''];

    if (d.etapa === 'confirmado') {
      return publicaFim(
        d,
        'ui-agendar ui-agendar--confirmado',
        'calendar-check',
        'Horário agendado!',
        `<p class="ui-agendar__anote">Anote: ${esc(d.servicos[d.servico][0])}, ${esc(d.diaTitulo.toLowerCase())}, ${esc(h)}, com ${esc(q)}.</p>${botao({ tipo: 'contorno', icone: 'calendar-plus', texto: 'Adicionar ao calendário' })}<p class="ui-publica__texto-fim">Se já conversamos pelo WhatsApp, a confirmação chega por lá. Para mudar ou cancelar, fale com a gente.</p>`,
      );
    }

    const op = (c, a, b, on) =>
      `<span class="ui-opcao ui-opcao--${c}${on ? ' ui-opcao--escolhida' : ''}"><span class="ui-opcao__textos"><span class="ui-opcao__nome">${esc(a)}</span>${b ? `<span class="ui-opcao__detalhe">${esc(b)}</span>` : ''}</span></span>`;
    const horario =
      d.etapa === 'servico'
        ? '<p class="ui-agendar__espera">Escolha o serviço</p>'
        : `<div class="ui-agendar__bloco ui-agendar__horario"><p class="ui-publica__legenda">Dia e horário</p>${
            d.etapa === 'escolhido'
              ? `<div class="ui-agendar__escolhido"><p class="ui-agendar__resumo"><span class="ui-agendar__quando">${esc(d.diaTitulo)} às ${esc(h)}</span><span class="ui-agendar__com">com ${esc(q)}</span></p>${botao({ tipo: 'contorno', tamanho: 'sm', texto: 'Trocar' })}</div>`
              : `<div class="ui-agendar__semana">${botao({ tipo: 'contorno', tamanho: 'icone', icone: 'chevron-left', estado: d.semanaAnterior ? '' : 'desligado' })}<span class="ui-agendar__periodo">${esc(d.semana)}</span>${botao({ tipo: 'contorno', tamanho: 'icone', icone: 'chevron-right' })}</div><div class="ui-agendar__dias">${d.dias.map((x, i) => op('dia', x, '', i === d.dia)).join('')}</div><p class="ui-agendar__dia">${esc(d.diaTitulo)}</p><div class="ui-agendar__horas">${d.horas.map(([x, y], i) => op('hora', x, 'com ' + y, d.marcada && i === d.hora)).join('')}</div>`
          }</div>`;

    return publica(
      d,
      'ui-agendar',
      `<div class="ui-publica__cabeca"><p class="ui-publica__quem">${esc(d.empresa)}</p><h1 class="ui-publica__titulo">Agendar horário</h1></div><div class="ui-agendar__bloco ui-agendar__servicos"><p class="ui-publica__legenda">Serviço</p>${d.servicos.map(([x, y], i) => op('servico', x, y, d.etapa !== 'servico' && i === d.servico)).join('')}</div>${horario}${
        d.dados
          ? `<div class="ui-agendar__dados"><p class="ui-publica__legenda ui-agendar__risco">Seus dados</p>${campo({ rotulo: 'Nome', obrigatorio: true, valor: d.nome, classe: 'ui-agendar__nome' })}${campo({ rotulo: 'WhatsApp com DDD', obrigatorio: true, valor: d.telefone, ajuda: 'Se já conversamos pelo WhatsApp, a confirmação e o lembrete chegam por lá.', classe: 'ui-agendar__telefone' })}</div>${d.privacidade ? `<p class="ui-agendar__privacidade">Usamos seu nome e telefone só para marcar este horário e falar com você sobre ele pelo WhatsApp (confirmação, lembrete e, se o serviço pedir, uma ficha). Você pode pedir para parar de receber mensagens ou para apagar seus dados quando quiser.</p>` : ''}<div class="ui-agendar__aceite">${caixa({ marcada: d.aceite })}Li e aceito o aviso de privacidade</div>${botao({ texto: 'Agendar', classe: 'ui-publica__enviar' })}`
          : ''
      }`,
    );
  };

  /* ---------- 14 e 17: lista de leads e troca em lote ---------- */
  const COR_ETAPA = { 'Novo contato': '#3b82f6', Qualificação: '#6366f1' };
  /** Linha da lista de leads. `nova` pinta o fundo de seleção para o lead que acabou de chegar. */
  const linhaLead = (o = {}) => {
    const d = {
      nome: 'Helena Martins',
      email: 'helena@exemplo.com.br',
      telefone: '(11) 90000-0101',
      origem: 'WhatsApp',
      etapa: 'Novo contato',
      valor: 8900,
      responsavel: 'Camila Rocha',
      ...o,
    };

    return `<div class="ui ui-lead${d.marcado ? ' ui-lead--marcado' : ''}${X(d)}"${A({ largura: 1000, ...d })}><span class="ui-lead__caixa">${caixa({ marcada: d.marcado })}</span><span class="ui-lead__nome">${esc(d.nome)}</span><span class="ui-lead__email">${esc(d.email)}</span><span class="ui-lead__telefone">${esc(d.telefone)}</span><span class="ui-lead__origem">${selo({ tom: 'tipo', texto: d.origem })}</span><span class="ui-lead__etapa"><span class="ui ui-selo ui-selo--tipo"><span class="ui-lead__cor" style="background:${esc(d.cor || COR_ETAPA[d.etapa] || '#3b82f6')}"></span>${esc(d.etapa)}</span></span><span class="ui-lead__responsavel">${d.responsavel ? esc(d.responsavel) : '<span class="ui-lead__sem">—</span>'}</span></div>`;
  };
  const LEADS = [
    {
      nome: 'Leonardo Assis',
      email: 'leonardo@exemplo.com.br',
      telefone: '(11) 90000-0190',
      origem: 'Instagram',
      responsavel: '',
    },
    {},
    {
      nome: 'Edson Barreto',
      email: 'edson@exemplo.com.br',
      telefone: '(11) 90000-0106',
      origem: 'Indicação',
      responsavel: 'Bianca Prado',
    },
    {
      nome: 'Thiago Moura',
      email: 'thiago@exemplo.com.br',
      telefone: '(11) 90000-0108',
      origem: 'Indicação',
      etapa: 'Qualificação',
    },
  ];
  const listaLeads = (o = {}) => {
    const d = { leads: LEADS, ...o };
    const t = (c, n) => `<span class="ui-lead__${c}">${n}</span>`;

    return `<div class="ui ui-lista-leads${X(d)}"${A({ largura: 1000, ...d })}><div class="ui-lista-leads__titulos">${t('caixa', caixa({ marcada: d.leads.every((l) => l.marcado) }))}${t('nome', 'Nome')}${t('email', 'E-mail')}${t('telefone', 'Telefone')}${t('origem', 'Origem do lead')}${t('etapa', 'Etapa')}${t('responsavel', 'Responsável')}</div>${junta(d.leads, (l) => linhaLead({ largura: '100%', ...l }))}</div>`;
  };
  /** Faixa que aparece ao marcar leads. */
  const barraSelecao = (o = {}) => {
    const d = { quantos: 50, ...o };

    return `<div class="ui ui-selecao${X(d)}"${A({ largura: 1000, ...d })}>${selo({ tom: 'neutro', texto: `${d.quantos} selecionados`, classe: 'ui-selecao__quantos' })}<span class="ui-selecao__nota">${d.quantos === 2 ? '' : 'Mesclar exige exatamente 2 leads.'}</span>${botao({ tamanho: 'sm', icone: 'pencil-line', texto: 'Editar em massa', classe: 'ui-selecao__editar' })}${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'combine', texto: 'Mesclar', estado: d.quantos === 2 ? '' : 'desligado' })}${botao({ tipo: 'contorno', tamanho: 'sm', texto: 'Limpar seleção' })}</div>`;
  };
  /** Diálogo "Editar em massa". responsavel: nome escolhido; lista: true abre as opções. */
  const editarEmMassa = (o = {}) => {
    const d = {
      quantos: 50,
      alterar: 'responsável',
      responsavel: '',
      lista: false,
      opcoes: [
        'Sem responsável',
        'Bianca Prado',
        'Camila Rocha',
        'Marcos Teixeira',
        'Rafael Nunes',
      ],
      ativa: -1,
      ...o,
    };

    return dialogo({
      titulo: 'Editar em massa',
      subtitulo: `Marque o que muda nos ${d.quantos} leads selecionados. O resto fica como está.`,
      id: d.id,
      classe: 'ui-massa ' + (d.classe || ''),
      estilo: 'width:512px;' + (d.estilo || ''),
      conteudo: `<div class="ui-massa__campos">${junta(
        ['etapa', 'origem do lead', 'responsável', 'etiquetas'],
        (n) => {
          const on = n === d.alterar;

          return `<div class="ui-massa__campo${on ? ' ui-massa__campo--ligado' : ''}"><span class="ui-massa__rotulo">${caixa({ marcada: on })}Alterar ${n}</span>${on ? campo({ tipo: 'select', valor: d.responsavel, dica: 'Selecione', classe: 'ui-massa__valor' }) + (d.lista ? `<span class="ui-massa__opcoes">${d.opcoes.map((k, i) => `<span class="ui-massa__opcao${i === d.ativa ? ' ui-massa__opcao--ativa' : ''}">${esc(k)}</span>`).join('')}</span>` : '') : ''}</div>`;
        },
      )}</div>`,
      rodape:
        botao({ tipo: 'contorno', texto: 'Cancelar' }) +
        botao({ texto: `Aplicar a ${d.quantos} leads`, classe: 'ui-massa__aplicar' }),
    });
  };

  /* ---------- 15: CNPJ ---------- */
  /** Campo CNPJ do novo lead. estado: '' | consultando | achou. sugestoes: {campo, texto}. */
  const cnpj = (o = {}) => {
    const d = {
      valor: '99.345.678/0001-73',
      estado: '',
      cursor: false,
      sugestoes: [
        { campo: 'Empresa', texto: 'Prates Materiais Ltda.' },
        { campo: 'Cidade', texto: 'Santo André' },
        { campo: 'UF', texto: 'SP' },
      ],
      ...o,
    };

    return `<div class="ui ui-cnpj${X(d)}"${A({ largura: 474, ...d })}>${campo({ rotulo: 'CNPJ', valor: d.valor, dica: '00.000.000/0000-00', cursor: d.cursor, estado: d.cursor ? 'foco' : '', classe: 'ui-cnpj__campo' })}<div class="ui-cnpj__busca">${botao({ tipo: 'contorno', tamanho: 'sm', icone: d.estado === 'consultando' ? 'loader-circle' : 'search', texto: d.estado === 'consultando' ? 'Consultando a Receita…' : 'Buscar dados na Receita', estado: d.valor && d.valor.length === 18 ? '' : 'desligado', classe: 'ui-cnpj__buscar' })}</div>${
      d.estado === 'achou'
        ? `<div class="ui-cnpj__sugestoes">${junta(d.sugestoes, (s) => `<div class="ui-cnpj__sugestao">${caixa({ marcada: true, classe: 'ui-cnpj__caixa' })}<span class="ui-cnpj__dado"><span class="ui-cnpj__rotulo">${esc(s.campo)}</span><span class="ui-cnpj__texto">${esc(s.texto)}</span></span></div>`)}</div><div class="ui-cnpj__acoes">${botao({ tamanho: 'sm', texto: 'Aplicar ao formulário', classe: 'ui-cnpj__aplicar' })}${botao({ tipo: 'contorno', tamanho: 'sm', texto: 'Fechar' })}</div>`
        : ''
    }</div>`;
  };

  void [{ ic: 'loader-circle' }, { ic: 'search' }];

  /* ---------- 16: distribuição de leads ---------- */
  const regra = (o = {}) => {
    const d = {
      ordem: 1,
      nome: 'Oficinas e indústrias',
      condicao: 'Segmento é um de Oficina mecânica, Indústria, Construção, Logística',
      destino: 'Rafael Nunes',
      ligada: true,
      ...o,
    };

    return `<div class="ui ui-regra${X(d)}"${A({ largura: 862, ...d })}><span class="ui-regra__alca">${I('grip-vertical', 16)}</span><span class="ui-regra__ordem">${esc(d.ordem)}.</span><div class="ui-regra__textos"><p class="ui-regra__nome">${esc(d.nome)}</p><p class="ui-regra__condicao">${esc(d.condicao)} <span class="ui-regra__seta">→</span> <span class="ui-regra__destino">${esc(d.destino)}</span></p></div><span class="ui-regra__ligada">${chave({ ligada: d.ligada })}${d.ligada ? 'Ligada' : 'Desligada'}</span><span class="ui-regra__acoes">${junta(['arrow-up', 'arrow-down', 'pencil', 'trash-2'], (i) => botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: i, estado: i === 'arrow-up' && d.ordem === 1 ? 'desligado' : '' }))}</span></div>`;
  };

  void [{ ic: 'arrow-up' }, { ic: 'arrow-down' }];

  const distribuicao = (o = {}) => {
    const d = {
      ligada: true,
      padrao: 'Rodízio geral (todos os usuários ativos)',
      regras: [
        {},
        {
          ordem: 2,
          nome: 'Escritórios, clínicas e escolas',
          condicao: 'Segmento é um de Escritório, Saúde, Educação, Varejo, Hotelaria, Serviços',
          destino: 'Grupo Equipe de escritórios',
        },
      ],
      ...o,
    };

    return `<div class="ui ui-distribuicao${X(d)}"${A({ largura: 862, ...d })}><div class="ui-distribuicao__geral"><span class="ui-distribuicao__chave">${chave({ ligada: d.ligada })}Distribuir leads novos automaticamente</span>${campo({ rotulo: 'Se nenhuma regra se aplicar', tipo: 'select', valor: d.padrao, classe: 'ui-distribuicao__padrao' })}</div><div class="ui-distribuicao__regras"><div class="ui-distribuicao__topo"><div class="ui-distribuicao__titulos"><h3 class="ui-distribuicao__titulo">Regras</h3><p class="ui-distribuicao__sub">Avaliadas de cima para baixo: a primeira que se aplicar define o responsável. ${d.regras.length}/50</p></div>${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'plus', texto: 'Nova regra' })}</div><div class="ui-distribuicao__lista">${junta(d.regras, (r) => regra({ largura: '100%', ...r }))}</div></div></div>`;
  };

  /* ---------- 19: painel do negócio, para ler antes da ligação ---------- */
  const contato = (o = {}) => {
    const d = {
      negocio: 'Contrato anual de suprimentos',
      nome: 'Gustavo Leal',
      valor: 126000,
      etapa: 'Negociação',
      funil: 'Vendas',
      responsavel: 'Camila Rocha',
      probabilidade: '75%',
      tarefa: { titulo: 'Fechar a condição de pagamento', data: '11/02/2027', atrasada: true },
      telefone: '(11) 90000-0120',
      email: 'gustavo@exemplo.com.br',
      interacao: '11/02/2027',
      agendamentos: [
        {
          quando: 'ter, 16/02 às 10:00',
          selo: 'Confirmado',
          tom: 'sucesso',
          texto: 'Reunião comercial com Camila Rocha · pela equipe',
        },
      ],
      historico: [],
      ...o,
    };
    const dado = (r, v) =>
      `<div class="ui-contato__dado"><span class="ui-contato__rotulo">${r}</span><span class="ui-contato__info">${esc(v)}</span></div>`;
    const linha = (r, v) =>
      `<div class="ui-contato__linha"><span class="ui-contato__chave">${r}</span><span class="ui-contato__texto">${v}</span></div>`;
    const secao = (n, t, b, c) =>
      `<div class="ui-contato__secao ui-contato__secao--${n}"><div class="ui-contato__topo"><h3 class="ui-contato__subtitulo">${t}</h3>${b}</div>${c}</div>`;

    return `<div class="ui ui-contato${X(d)}"${A({ largura: 576, ...d })}><div class="ui-contato__cabeca"><h2 class="ui-contato__titulo">${esc(d.negocio)}</h2><p class="ui-contato__nome">${esc(d.nome)}</p></div>${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'x', classe: 'ui-contato__fechar' })}<div class="ui-contato__corpo"><div class="ui-contato__resumo"><div class="ui-contato__alto"><div class="ui-contato__quanto"><span class="ui-contato__rotulo">Valor</span><span class="ui-contato__valor">${dinheiro(d.valor)}</span></div><div class="ui-contato__onde"><span class="ui-contato__rotulo">Etapa</span>${selo({ tom: 'etapa', texto: d.etapa, classe: 'ui-contato__etapa' })}</div></div><div class="ui-contato__dados">${dado('Funil', d.funil)}${dado('Responsável', d.responsavel)}${dado('Probabilidade', d.probabilidade)}</div></div><div class="ui-contato__acoes">${botao({ tipo: 'ganhou', icone: 'check', texto: 'Ganhou' })}${botao({ tipo: 'perdeu', icone: 'x', texto: 'Perdeu' })}${botao({ tipo: 'contorno', icone: 'pencil', texto: 'Editar negócio' })}${botao({ tipo: 'contorno', icone: 'arrow-right-left', texto: 'Mover para…' })}${botao({ tipo: 'fantasma', tamanho: 'icone', icone: 'ellipsis' })}</div>${
      d.tarefa
        ? secao(
            'tarefa',
            'Próxima tarefa',
            botao({ tipo: 'contorno', tamanho: 'sm', icone: 'plus', texto: 'Criar tarefa' }),
            `<p class="ui-contato__tarefa">${I('calendar-clock', 16, 'ui-contato__relogio')}<span class="ui-contato__proxima"><span class="ui-contato__tarefa-nome">${esc(d.tarefa.titulo)}</span><span class="ui-contato__prazo${d.tarefa.atrasada ? ' ui-contato__prazo--atrasado' : ''}">${esc(d.tarefa.data)}${d.tarefa.atrasada ? ' · atrasada' : ''}</span></span></p>`,
          )
        : ''
    }${secao(
      'lead',
      'Lead',
      botao({ tipo: 'contorno', tamanho: 'sm', icone: 'pencil', texto: 'Editar lead' }),
      `<div class="ui-contato__linhas">${linha('Nome', esc(d.nome))}${linha('Telefone', `${esc(d.telefone)}<span class="ui-contato__ligar">${botao({ tipo: 'contorno', tamanho: 'xs', icone: 'message-circle', texto: 'WhatsApp' })}${botao({ tipo: 'contorno', tamanho: 'xs', icone: 'phone', texto: 'Ligar', classe: 'ui-contato__telefone' })}</span>`)}${linha('E-mail', esc(d.email))}${linha('Última interação', esc(d.interacao))}</div>`,
    )}${
      d.agendamentos.length
        ? secao(
            'agenda',
            'Agendamentos',
            '',
            junta(
              d.agendamentos,
              (g) =>
                `<div class="ui-contato__agendamento"><div class="ui-contato__quando">${esc(g.quando)}${selo({ tom: g.tom || 'contorno', texto: g.selo })}</div><p class="ui-contato__sobre">${esc(g.texto)}</p></div>`,
            ),
          )
        : ''
    }${
      d.historico.length
        ? secao(
            'historico',
            'Histórico recente',
            '<span class="ui-contato__rotulo">Deste negócio</span>',
            `<div class="ui-contato__mudancas">${junta(d.historico, (h) => `<div class="ui-contato__mudanca">${esc(h.texto)}<span class="ui-contato__rotulo">${esc(h.data)}</span></div>`)}</div>`,
          )
        : ''
    }</div></div>`;
  };

  /* ---------- 20: permissões por campo ---------- */
  /** campos: {nome, operador, assistente}. Valores do produto: Editar | Ver | Oculto. */
  const permissoes = (o = {}) => {
    const d = {
      campos: [
        { nome: 'Nome', operador: 'Editar', assistente: 'Oculto' },
        { nome: 'Segmento', extra: 'personalizado', operador: 'Editar', assistente: 'Oculto' },
        { nome: 'Telefone', operador: 'Editar', assistente: 'Oculto' },
      ],
      destaque: '',
      ...o,
    };
    const c = (t, w) => `<span class="ui-tabela__celula" style="width:${w}%">${t}</span>`;
    const s = (k, papel) =>
      campo({
        tipo: 'select',
        valor: k[papel],
        estado: d.destaque === `${k.nome}:${papel}` ? 'foco' : '',
        classe: `ui-permissoes__valor ui-permissoes__valor--${papel}${k.nome === 'Nome' && papel === 'operador' ? ' ui-permissoes__valor--fixo' : ''}`,
      });

    return `<div class="ui ui-tabela ui-permissoes${X(d)}"${A({ largura: 862, ...d })}><div class="ui-tabela__titulos">${c('Campo', 37.84)}${c('Operador', 31.08)}${c('Assistente', 31.08)}</div>${junta(d.campos, (k) => linhaTabela(c(`<span class="ui-permissoes__campo">${esc(k.nome)}${k.extra ? `<span class="ui-permissoes__extra">${esc(k.extra)}</span>` : ''}</span>`, 37.84) + c(s(k, 'operador'), 31.08) + c(s(k, 'assistente'), 31.08), ' ui-permissoes__linha'))}</div>`;
  };

  /* ---------- 24: o que o bot pode fazer ---------- */
  /** acoes: {nome, nivel}. Níveis: Faz sozinho | Pede minha aprovação | Passa para a equipe | Nunca faz. */
  const autonomia = (o = {}) => {
    const d = {
      titulo: 'Agenda',
      acoes: [
        { nome: 'Consultar horários livres', nivel: 'Faz sozinho' },
        { nome: 'Reservar horário', nivel: 'Pede minha aprovação' },
      ],
      destaque: -1,
      ...o,
    };

    return `<div class="ui ui-autonomia${X(d)}"${A({ largura: 894, ...d })}>${d.titulo ? `<h3 class="ui-autonomia__titulo">${esc(d.titulo)}</h3>` : ''}<div class="ui-autonomia__lista">${d.acoes.map((a, i) => `<div class="ui-autonomia__linha"><span class="ui-autonomia__acao">${esc(a.nome)}${botao({ tipo: 'fantasma', tamanho: 'icone-xs', icone: 'circle-question-mark', px: 13 })}</span>${campo({ tipo: 'select', valor: a.nivel, estado: d.destaque === i ? 'foco' : '', classe: 'ui-autonomia__nivel' })}</div>`).join('')}</div></div>`;
  };

  /* ---------- 21: quadro da equipe ---------- */
  /** Cartão da equipe. prioridade: baixa | media | alta | urgente; prazoEstado: scheduled | today | overdue | done. */
  const cartaoEquipe = (o = {}) => {
    const d = {
      titulo: 'Rios Coworking: 60 estações de trabalho',
      descricao:
        'Entrega em duas viagens, pela doca lateral. A montagem começa no mesmo dia, no segundo andar.',
      dias: 2,
      prioridade: 'alta',
      etiquetas: [
        { texto: 'Mobiliário', cor: 'azul' },
        { texto: 'Montagem', cor: 'roxo' },
      ],
      prazo: '16/02/2027',
      prazoEstado: 'scheduled',
      feitos: 2,
      itens: 4,
      comentarios: 2,
      responsavel: 'Camila Rocha',
      ...o,
    };
    const P = { baixa: 'Baixa', media: 'Média', alta: 'Alta', urgente: 'Urgente' };

    return `<div class="ui ui-cartao-equipe${d.estado ? ' ui-cartao-equipe--' + esc(d.estado) : ''}${X(d)}"${A({ largura: 283, ...d })}><p class="ui-cartao-equipe__tempo">${esc(d.dias)} ${d.dias === 1 ? 'dia' : 'dias'} nesta coluna</p><div class="ui-cartao-equipe__etiquetas">${d.prioridade ? `<span class="ui-ficha ui-ficha--${esc(d.prioridade)}">${P[d.prioridade]}</span>` : ''}${junta(d.etiquetas, (e) => `<span class="ui-ficha ui-ficha--${esc(e.cor || 'cinza')}">${esc(e.texto)}</span>`)}</div><p class="ui-cartao-equipe__titulo">${esc(d.titulo)}</p>${d.descricao ? `<p class="ui-cartao-equipe__descricao">${esc(d.descricao)}</p>` : ''}<div class="ui-cartao-equipe__pe"><div class="ui-cartao-equipe__fatos">${d.prazo ? `<span class="ui-ficha ui-ficha--${esc(d.prazoEstado)} ui-cartao-equipe__prazo">${I('calendar-days', 12)}${esc(d.prazo)}</span>` : ''}${d.itens ? `<span class="ui-ficha ui-cartao-equipe__checklist">${I('square-check-big', 12)}${esc(d.feitos)}/${esc(d.itens)}</span>` : ''}${d.comentarios ? `<span class="ui-cartao-equipe__comentarios">${I('message-square', 14)}${esc(d.comentarios)}</span>` : ''}</div><div class="ui-cartao-equipe__quem">${botao({ tipo: 'fantasma', tamanho: 'icone-xs', icone: 'ellipsis', px: 16, classe: 'ui-cartao-equipe__mais' })}${avatar({ tom: 'azul', nome: d.responsavel })}</div></div></div>`;
  };
  /** Coluna da equipe. limite mostra "2/3". `sobre: true` = recebendo um cartão. */
  const colunaEquipe = (o = {}) => {
    const d = {
      nome: 'Pedido confirmado',
      cartoes: [
        {},
        {
          titulo: 'Moreira Imóveis: mesas das 3 filiais',
          descricao: 'Uma filial por dia, começando por Santo André.',
          dias: 1,
          prioridade: 'media',
          etiquetas: [{ texto: 'Mobiliário', cor: 'azul' }],
          prazo: '17/02/2027',
          feitos: 1,
          itens: 2,
          comentarios: 0,
          responsavel: 'Bianca Prado',
        },
      ],
      ...o,
    };

    return `<div class="ui ui-coluna-equipe${d.sobre ? ' ui-coluna-equipe--sobre' : ''}${X(d)}"${A({ largura: 312, ...d })}><div class="ui-coluna-equipe__topo"><h2 class="ui-coluna-equipe__nome"><span class="ui-coluna-equipe__texto">${esc(d.nome)}</span><span class="ui-coluna-equipe__quantos">${d.cartoes.length}${d.limite ? `/${esc(d.limite)}` : ''}</span></h2><span class="ui-coluna-equipe__acoes">${junta(['arrow-left', 'arrow-right', 'pencil', 'trash-2'], (i) => botao({ tipo: 'fantasma', tamanho: 'icone-xs', icone: i, px: 14 }))}</span></div><div class="ui-coluna-equipe__cartoes">${junta(d.cartoes, (c) => cartaoEquipe({ largura: '100%', ...c }))}</div><span class="ui-coluna-equipe__novo">${I('plus', 16)}Adicionar card</span></div>`;
  };

  void [{ ic: 'arrow-left' }];

  /** Checklist aberta no card. itens: {texto, feito}. */
  const checklist = (o = {}) => {
    const d = {
      itens: [
        { texto: 'Carregar o caminhão', feito: true },
        { texto: 'Avisar o cliente da saída', feito: true },
        { texto: 'Colher a assinatura' },
      ],
      ...o,
    };
    const n = d.itens.filter((i) => i.feito).length;
    const pc = Math.round((n / (d.itens.length || 1)) * 100);

    return `<div class="ui ui-checklist${X(d)}"${A({ largura: 640, ...d })}><div class="ui-checklist__topo"><h3 class="ui-checklist__titulo">${I('square-check-big', 14)}Checklist</h3><span class="ui-checklist__conta">${n}/${d.itens.length} · ${pc}%</span></div><div class="ui-checklist__trilho"><div class="ui-checklist__barra" style="width:${pc}%"></div></div>${junta(
      d.itens,
      (i) =>
        `<div class="ui-checklist__item${i.feito ? ' ui-checklist__item--feito' : ''}">${caixa({ marcada: i.feito })}<span class="ui-checklist__texto">${esc(i.texto)}</span>${botao({ tipo: 'fantasma', tamanho: 'icone-xs', icone: 'x', px: 14, classe: 'ui-checklist__tirar' })}</div>`,
    )}</div>`;
  };

  void [
    { ic: 'plus' },
    { ic: 'pencil' },
    { ic: 'trash-2' },
    { ic: 'lock' },
    { ic: 'link-2' },
    { ic: 'external-link' },
    { ic: 'triangle-alert' },
    { ic: 'arrow-right-left' },
    { ic: 'x' },
  ];

  const cancelar = () => botao({ tipo: 'contorno', texto: 'Cancelar' });
  const foco = (d, nome) => (d.foco === nome ? { estado: 'foco', cursor: true } : {});

  /* ---------- roteiro 11: Novo funil ---------- */
  const [AZUL, INDIGO, ROXO, AMBAR, VERDE, VERMELHO] = [
    '#3b82f6',
    '#6366f1',
    '#8b5cf6',
    '#f59e0b',
    '#22c55e',
    '#ef4444',
  ];
  const MODELOS = [
    {
      nome: 'Vendas simples',
      tipo: 'Vendas',
      efeito: 'Ganhar aqui conta como venda: a pessoa vira Cliente e entra na previsão.',
      etapas: [
        ['Novo', AZUL],
        ['Em contato', INDIGO],
        ['Qualificado', ROXO],
        ['Proposta', AMBAR],
        ['Negociação', AMBAR],
        ['Ganho', VERDE],
        ['Perdido', VERMELHO],
      ],
    },
    {
      nome: 'Clínica com agendamento',
      tipo: 'Vendas',
      efeito:
        'Ganhar aqui conta como venda: quem fecha o tratamento vira Cliente e entra na previsão.',
      etapas: [
        ['Novo contato', AZUL],
        ['Qualificado', INDIGO],
        ['Consulta agendada', ROXO],
        ['Compareceu', AMBAR],
        ['Fechou tratamento', VERDE],
        ['Perdido', VERMELHO],
      ],
    },
    {
      nome: 'Serviço com orçamento',
      tipo: 'Vendas',
      efeito: 'Ganhar aqui conta como venda: o orçamento fechado vira Cliente e entra na previsão.',
      etapas: [
        ['Novo', AZUL],
        ['Orçamento enviado', ROXO],
        ['Negociação', AMBAR],
        ['Fechado', VERDE],
        ['Perdido', VERMELHO],
      ],
    },
    {
      nome: 'Pós-venda',
      tipo: 'Atendimento',
      efeito:
        'Não conta como venda nem entra na previsão: acompanha o que acontece depois da venda ganha.',
      etapas: [
        ['Aguardando início', AZUL],
        ['Em atendimento', AMBAR],
        ['Concluído', VERDE],
        ['Cancelado', VERMELHO],
      ],
    },
    {
      nome: 'Em branco',
      tipo: 'Vendas',
      efeito:
        'Começa só com Novo, Ganho e Perdido para você criar as suas etapas. Ganhar aqui conta como venda.',
      etapas: [
        ['Novo', AZUL],
        ['Ganho', VERDE],
        ['Perdido', VERMELHO],
      ],
    },
  ];
  /** Cartão de um modelo de funil. etapas: [nome, cor]. */
  const modeloFunil = (o = {}) => {
    const d = { ...MODELOS[2], ...o };

    return `<div class="ui ui-modelo${d.escolhido ? ' ui-modelo--escolhido' : ''}${X(d)}"${A(d)}><div class="ui-modelo__topo"><span class="ui-modelo__nome">${esc(d.nome)}</span><span class="ui-modelo__tipo">${esc(d.tipo)}</span></div><p class="ui-modelo__efeito">${esc(d.efeito)}</p><div class="ui-modelo__etapas">${junta(d.etapas, ([n, c]) => `<span class="ui-modelo__etapa"><span class="ui-modelo__cor" style="background:${esc(c)}"></span>${esc(n)}</span>`)}</div></div>`;
  };
  /** Diálogo "Novo funil". escolhido: índice do modelo (-1 = nenhum). */
  const novoFunil = (o = {}) => {
    const d = { modelos: MODELOS, escolhido: 2, usados: 2, limite: 5, ...o };
    const nome = d.nome ?? d.modelos[d.escolhido]?.nome ?? '';

    return dialogo({
      titulo: 'Novo funil',
      subtitulo: 'Escolha um modelo. Ele já traz as etapas, que você ajusta depois.',
      id: d.id,
      classe: 'ui-novo-funil ' + (d.classe || ''),
      largura: d.largura || 512,
      estilo: d.estilo,
      conteudo:
        `<p class="ui-novo-funil__nota">Crie outro funil só se a forma de vender for diferente. Para outro tipo de cliente, use uma lista ou uma etiqueta.</p><div class="ui-novo-funil__modelos"><div class="ui-novo-funil__linha"><span class="ui-novo-funil__rotulo">Modelo</span><span class="ui-novo-funil__usados">${esc(d.usados)} de ${esc(d.limite)} funis</span></div><div class="ui-novo-funil__lista">${d.modelos.map((m, i) => modeloFunil({ ...m, escolhido: i === d.escolhido })).join('')}</div></div>` +
        campo({
          rotulo: 'Nome do funil',
          obrigatorio: true,
          valor: nome,
          ...foco(d, 'nome'),
          classe: 'ui-novo-funil__nome',
        }),
      rodape: cancelar() + botao({ texto: 'Criar funil', classe: 'ui-novo-funil__criar' }),
    });
  };

  /* ---------- roteiro 14: grupo e regra de distribuição ---------- */
  /** Diálogo "Novo grupo". membros: [nome, marcado]. */
  const novoGrupo = (o = {}) => {
    const d = {
      nome: 'Equipe comercial',
      membros: [
        ['Bianca Prado', true],
        ['Camila Rocha', true],
        ['Marcos Teixeira', false],
        ['Rafael Nunes', true],
      ],
      ...o,
    };

    return dialogo({
      titulo: 'Novo grupo',
      subtitulo: 'Um grupo pode ser o destino de uma regra de distribuição.',
      id: d.id,
      classe: 'ui-grupo ' + (d.classe || ''),
      largura: d.largura || 512,
      estilo: d.estilo,
      conteudo:
        campo({
          rotulo: 'Nome',
          obrigatorio: true,
          valor: d.nome,
          dica: 'Ex.: Vendas SP',
          ...foco(d, 'nome'),
          classe: 'ui-grupo__nome',
        }) +
        `<div class="ui-grupo__bloco"><p class="ui-grupo__legenda">Membros</p><div class="ui-grupo__membros">${junta(d.membros, ([n, on]) => `<span class="ui-grupo__membro">${caixa({ marcada: on })}${esc(n)}</span>`)}</div></div><p class="ui-grupo__nota">Os leads do grupo vão para os membros ativos em rodízio. Sem membro ativo, a regra é pulada e vale a próxima.</p>`,
      rodape: cancelar() + botao({ texto: 'Criar grupo', classe: 'ui-grupo__criar' }),
    });
  };
  /** Seção "Grupos" da distribuição. itens: { nome, membros: [nomes] }. */
  const grupos = (o = {}) => {
    const d = {
      itens: [
        { nome: 'Equipe comercial', membros: ['Camila Rocha', 'Rafael Nunes', 'Bianca Prado'] },
      ],
      ...o,
    };

    return `<div class="ui ui-grupos${X(d)}"${A({ largura: 862, ...d })}><div class="ui-grupos__topo"><div class="ui-grupos__titulos"><h3 class="ui-grupos__titulo">Grupos</h3><p class="ui-grupos__sub">Usuários que recebem leads em rodízio.</p></div>${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'plus', texto: 'Novo grupo', classe: 'ui-grupos__novo' })}</div><div class="ui-grupos__lista">${junta(d.itens, (g) => `<div class="ui-grupos__item"><div class="ui-grupos__textos"><p class="ui-grupos__nome">${esc(g.nome)}</p><p class="ui-grupos__membros">${esc((g.membros || []).join(', '))}</p></div><span class="ui-grupos__acoes">${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'pencil' })}${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'trash-2' })}</span></div>`)}</div></div>`;
  };
  /** Diálogo "Nova regra" da distribuição. condicoes: { campo, operador, valor }. */
  const novaRegraDistribuicao = (o = {}) => {
    const d = {
      nome: 'Contatos de evento',
      condicoes: [{ campo: 'Origem do lead', operador: 'é', valor: 'Evento' }],
      destino: 'Grupo: Equipe comercial',
      ligada: true,
      ...o,
    };
    const sel = (rotulo, valor, c, mais) =>
      campo({ rotulo, tipo: 'select', valor, classe: 'ui-regra-nova__' + c, ...mais });

    return dialogo({
      titulo: 'Nova regra',
      subtitulo: 'Quem recebe os leads novos que atendem às condições.',
      id: d.id,
      classe: 'ui-regra-nova ' + (d.classe || ''),
      largura: d.largura || 576,
      estilo: d.estilo,
      conteudo:
        campo({
          rotulo: 'Nome da regra',
          obrigatorio: true,
          valor: d.nome,
          dica: 'Ex.: Leads do site',
          ...foco(d, 'nome'),
          classe: 'ui-regra-nova__nome',
        }) +
        `<div class="ui-regra-nova__quando"><p class="ui-regra-nova__legenda">Quando o lead</p><p class="ui-regra-nova__ajuda">Todas as condições precisam valer. Sem condição, a regra vale para todos os leads.</p>${d.condicoes.map((c, i) => `<div class="ui-regra-nova__condicao"><div class="ui-regra-nova__topo"><p class="ui-regra-nova__numero">Condição ${i + 1}</p>${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'trash-2' })}</div><div class="ui-regra-nova__campos">${sel('Campo', c.campo, 'campo', { obrigatorio: true, dica: 'Selecione' })}${c.campo ? `<div class="ui-regra-nova__par">${sel('Operador', c.operador ?? 'é', 'operador')}${sel('Valor', c.valor, 'valor', { dica: 'Selecione' })}</div>` : ''}</div></div>`).join('')}<div class="ui-regra-nova__mais">${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'plus', texto: 'Adicionar condição' })}</div></div>` +
        sel('Vai para', d.destino, 'destino', {
          obrigatorio: true,
          dica: 'Escolha um usuário ou grupo',
        }) +
        `<span class="ui-regra-nova__ligada">${chave({ ligada: d.ligada })}Regra ligada</span>`,
      rodape: cancelar() + botao({ texto: 'Salvar regra', classe: 'ui-regra-nova__salvar' }),
    });
  };

  /* ---------- roteiro 16: regra de campo e o que falta preencher ---------- */
  /** Lista de Configurações › Regras de campo. */
  const regrasDeCampo = (o = {}) => {
    const d = {
      itens: [
        {
          campo: 'Motivo da perda',
          sistema: true,
          texto: 'Para marcar o negócio como perdido, exigir Motivo da perda',
        },
        {
          campo: 'Quantidade de peças',
          texto: 'Para entrar em Proposta enviada, exigir Quantidade de peças',
        },
      ],
      ...o,
    };

    return `<div class="ui ui-regras-campo${X(d)}"${A({ largura: 922, ...d })}><div class="ui-regras-campo__topo"><p class="ui-regras-campo__sub">O que precisa estar preenchido para o negócio avançar, e os campos que dependem de outro.</p>${botao({ icone: 'plus', texto: 'Nova regra', classe: 'ui-regras-campo__nova' })}</div>${
      d.itens.length
        ? `<div class="ui-regras-campo__lista">${junta(d.itens, (r) => `<div class="ui-regras-campo__item"><div class="ui-regras-campo__textos"><p class="ui-regras-campo__campo">${esc(r.campo)}${r.sistema ? selo({ tom: 'contorno', texto: 'Sistema' }) : ''}</p><p class="ui-regras-campo__texto">${esc(r.texto)}</p></div><span class="ui-regras-campo__ligada">${chave({ ligada: r.ligada !== false })}${r.ligada === false ? 'Desligada' : 'Ligada'}</span>${r.sistema ? '' : `<span class="ui-regras-campo__acoes">${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'pencil' })}${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'trash-2' })}</span>`}</div>`)}</div>`
        : ''
    }</div>`;
  };
  /** Diálogo "Nova regra" de campo. aba: 'etapa' | 'campo'. marcadas: nomes das etapas ou Aberto/Ganho/Perdido. */
  const novaRegraCampo = (o = {}) => {
    const d = {
      aba: 'etapa',
      etapas: ['Novo contato', 'Qualificação', 'Proposta enviada', 'Negociação', 'Fechamento'],
      marcadas: ['Proposta enviada'],
      campo: 'Quantidade de peças',
      quando: '',
      entao: '',
      obriga: true,
      mostra: false,
      ...o,
    };
    const op = (t, on) =>
      `<span class="ui-regra-campo__opcao">${caixa({ marcada: on })}${esc(t)}</span>`;
    const caixas = (l) =>
      `<div class="ui-regra-campo__caixas">${junta(l, (n) => op(n, d.marcadas.includes(n)))}</div>`;
    const leg = (t) =>
      `<p class="ui-regra-campo__legenda">${t}<span class="ui-campo__obrigatorio">*</span></p>`;
    const sel = (rotulo, valor, c) =>
      campo({
        rotulo,
        obrigatorio: true,
        tipo: 'select',
        valor,
        dica: 'Selecione',
        classe: 'ui-regra-campo__' + c,
      });
    const p = d.marcadas.map((n) =>
      ['Aberto', 'Ganho', 'Perdido'].includes(n) ? `qualquer etapa de ${n.toLowerCase()}` : n,
    );
    const ou = p.length > 1 ? `${p.slice(0, -1).join(', ')} ou ${p.at(-1)}` : p[0];
    const frase =
      d.frase ??
      (d.aba === 'etapa' && ou && d.campo
        ? d.marcadas.length === 1 && ['Ganho', 'Perdido'].includes(d.marcadas[0])
          ? `Para marcar o negócio como ${d.marcadas[0].toLowerCase()}, exigir ${d.campo}.`
          : `Para entrar em ${ou}, exigir ${d.campo}.`
        : '');

    return dialogo({
      titulo: 'Nova regra',
      subtitulo: 'Quando um campo fica obrigatório ou aparece no formulário do lead.',
      id: d.id,
      classe: 'ui-regra-campo ' + (d.classe || ''),
      largura: d.largura || 512,
      estilo: d.estilo,
      conteudo: `${abas({ itens: ['Por etapa', 'Depende de outro campo'], ativa: d.aba === 'etapa' ? 0 : 1, classe: 'ui-regra-campo__abas' })}${
        d.aba === 'etapa'
          ? `<div class="ui-regra-campo__bloco">${leg('Para entrar em')}<div class="ui-regra-campo__etapas">${caixas(d.etapas)}<p class="ui-regra-campo__ou">Ou em qualquer etapa de:</p>${caixas(['Aberto', 'Ganho', 'Perdido'])}</div></div>${sel('Exigir o campo', d.campo, 'campo')}`
          : `${sel('Quando o campo', d.quando, 'quando')}${sel('Então o campo', d.entao, 'entao')}<div class="ui-regra-campo__bloco">${leg('O que acontece com ele')}<div class="ui-regra-campo__efeitos">${op('Fica obrigatório', d.obriga)}${op('Só aparece quando a condição vale', d.mostra)}</div></div>`
      }${frase ? `<p class="ui-regra-campo__frase">${esc(frase)}</p>` : ''}`,
      rodape: cancelar() + botao({ texto: 'Criar regra', classe: 'ui-regra-campo__criar' }),
    });
  };
  /** Diálogo que abre ao mover um cartão sem o dado exigido. campos: dados de UI.campo. */
  const faltaPreencher = (o = {}) => {
    const d = {
      nome: 'Marina Couto',
      destino: 'Proposta enviada',
      campos: [{ rotulo: 'Quantidade de peças' }],
      ...o,
    };

    return dialogo({
      titulo: 'Falta preencher para mover',
      subtitulo: `Para ir a ${d.destino}, ${d.nome} precisa destes dados.`,
      id: d.id,
      classe: 'ui-falta ' + (d.classe || ''),
      largura: d.largura,
      estilo: d.estilo,
      conteudo: junta(d.campos, (c) =>
        campo({ obrigatorio: true, ...c, classe: 'ui-falta__campo ' + (c.classe || '') }),
      ),
      rodape: cancelar() + botao({ texto: 'Salvar e mover', classe: 'ui-falta__salvar' }),
    });
  };

  /* ---------- roteiro 13: link de agendamento ---------- */
  /** Um link criado. */
  const linkCriado = (o = {}) => {
    const d = {
      nome: 'Toda a empresa',
      ativo: true,
      url: 'https://exemplo.com.br/agendar/aurora',
      ...o,
    };

    return `<div class="ui ui-link${X(d)}"${A(d)}><div class="ui-link__textos"><div class="ui-link__linha"><p class="ui-link__nome">${esc(d.nome)}</p>${selo({ tom: d.ativo ? 'sucesso' : 'neutro', texto: d.ativo ? 'Ativo' : 'Pausado', classe: 'ui-link__situacao' })}</div>${campo({ valor: d.url, classe: 'ui-link__url' })}</div><div class="ui-link__acoes">${botao({ tipo: 'contorno', tamanho: 'sm', texto: 'Copiar link', classe: 'ui-link__copiar', estado: d.copiar })}${botao({ tipo: 'fantasma', tamanho: 'sm', icone: 'external-link', texto: 'Abrir' })}${botao({ tipo: 'contorno', tamanho: 'sm', texto: d.ativo ? 'Pausar' : 'Reativar' })}${botao({ tipo: 'excluir', tamanho: 'sm', texto: 'Excluir link' })}</div></div>`;
  };
  /** Aba "Link de agendamento". links: dados de linkCriado; para: 'Toda a empresa' | 'Uma unidade' | 'Um profissional'. */
  const linkAgendamento = (o = {}) => {
    const d = {
      abas: true,
      textos: true,
      links: [{}],
      para: 'Toda a empresa',
      quem: '',
      criar: '',
      ...o,
    };

    return `<div class="ui ui-link-agenda${X(d)}"${A({ largura: 1126, ...d })}>${d.abas ? abas({ itens: ['Equipe e salas', 'Serviços', 'Expediente', 'Bloqueios', 'Regras', 'Link de agendamento'], ativa: 5, largura: '100%' }) : ''}${
      d.textos
        ? `<div class="ui-link-agenda__cabeca"><h2 class="ui-link-agenda__titulo">Link de agendamento</h2><p class="ui-link-agenda__sub">Um endereço público para o cliente escolher o serviço, o dia e o horário livre e agendar sozinho. Só funciona depois que você cria o link; dá para pausar e reativar no mesmo endereço, ou excluir de vez.</p></div><ul class="ui-link-agenda__pontos">${junta(['O cliente vê só os serviços e os horários livres, nunca a agenda ocupada nem outros clientes.', 'O agendamento entra na agenda já confirmado, com a confirmação, o lembrete e a ficha que você configurou.', 'Agendar pelo link não move o negócio no funil.'], (t) => `<li class="ui-link-agenda__ponto">${t}</li>`)}</ul>`
        : ''
    }<div class="ui-link-agenda__conteudo">${
      d.links.length ? `<div class="ui-link-agenda__lista">${junta(d.links, linkCriado)}</div>` : ''
    }<div class="ui-link-agenda__novo"><div class="ui-link-agenda__campos">${campo({ rotulo: 'Para quem', tipo: 'select', valor: d.para, classe: 'ui-link-agenda__para' })}${d.para === 'Toda a empresa' ? '' : campo({ rotulo: 'Unidade ou profissional', tipo: 'select', valor: d.quem || 'Escolha…', classe: 'ui-link-agenda__quem' })}</div><div class="ui-link-agenda__acao">${botao({ icone: 'link-2', texto: 'Criar link', classe: 'ui-link-agenda__criar', estado: d.criar })}</div></div></div></div>`;
  };

  /* ---------- roteiro 19: pendências da previsão ---------- */
  const BLOCOS = [
    {
      nome: 'Atrasados',
      numero: 3,
      soma: 102000,
      provavel: 77310,
      ajuda: 'Negócios abertos com data prevista antes de hoje.',
      alerta: true,
    },
    {
      nome: 'Sem previsão',
      numero: 2,
      soma: 81800,
      provavel: 27530,
      ajuda: 'Negócios abertos sem data prevista.',
      alerta: true,
    },
    {
      nome: 'Depois deste período',
      numero: 2,
      soma: 81700,
      provavel: 23110,
      ajuda: 'Negócios abertos com data prevista depois do último mês do período.',
    },
    {
      nome: 'Sem valor',
      numero: 0,
      ajuda: 'Negócios abertos sem valor, em qualquer data. Também aparecem no bloco da data.',
    },
  ];
  /** Um bloco. nome escolhe os textos do produto; numero 0 apaga o bloco; aberto: true é o bloco clicado. */
  const pendencia = (o = {}) => {
    const d = { ...(BLOCOS.find((b) => b.nome === (o.nome || 'Atrasados')) || {}), ...o };
    const m =
      d.numero === 0
        ? ' ui-pendencia--zero'
        : d.aberto
          ? ' ui-pendencia--aberta'
          : d.alerta
            ? ' ui-pendencia--alerta'
            : '';

    return `<div class="ui ui-pendencia${m}${X(d)}"${A(d)}><span class="ui-pendencia__nome">${d.alerta && d.numero !== 0 ? I('triangle-alert', 14, 'ui-pendencia__alerta') : ''}${esc(d.nome)}</span><span class="ui-pendencia__numero">${esc(d.numero)}</span>${
      d.numero !== 0 && d.soma !== undefined
        ? `<span class="ui-pendencia__soma">Soma ${dinheiro(d.soma)}</span>`
        : ''
    }${d.numero !== 0 && d.provavel !== undefined ? `<span class="ui-pendencia__provavel">Valor provável ${dinheiro(d.provavel)}</span>` : ''}<span class="ui-pendencia__ajuda">${esc(d.ajuda)}</span></div>`;
  };
  /** Os quatro blocos. aberto: nome do bloco clicado; colunas: 4 no computador, 1 ou 2 no vertical. */
  const pendencias = (o = {}) => {
    const d = { blocos: BLOCOS, aberto: '', colunas: 4, ...o };

    return `<div class="ui ui-pendencias${X(d)}"${A({ largura: d.colunas === 4 ? 1126 : d.colunas * 272 + (d.colunas - 1) * 12, ...d, estilo: `grid-template-columns:repeat(${d.colunas},minmax(0,1fr));${d.estilo || ''}` })}>${junta(d.blocos, (b) => pendencia({ ...b, aberto: b.nome === d.aberto }))}</div>`;
  };
  const ATRASADOS = [
    {
      nome: 'Daniela Furtado',
      etapa: 'Proposta enviada',
      valor: 14400,
      chance: 60,
      data: '02/02/2027',
      responsavel: 'Bianca Prado',
    },
    {
      nome: 'Leandro Vidal',
      etapa: 'Negociação',
      valor: 67800,
      chance: 75,
      data: '08/02/2027',
      responsavel: 'Rafael Nunes',
    },
    {
      nome: 'André Vasques',
      etapa: 'Fechamento',
      valor: 19800,
      chance: 90,
      data: '09/02/2027',
      responsavel: 'Rafael Nunes',
    },
  ];
  /** Lista que abre embaixo dos blocos. O botão só aparece com algum negócio marcado. */
  const pendenciasLista = (o = {}) => {
    const d = { titulo: 'Atrasados', linhas: ATRASADOS, marcados: true, ...o };
    const ls = d.linhas.map((l) => ({ ...l, marcado: l.marcado ?? d.marcados }));
    const n = ls.filter((l) => l.marcado).length;
    const c = (k, v) => `<span class="ui-atrasado__${k}">${v}</span>`;

    void `<i class="ui-atrasado__caixa"></i><i class="ui-atrasado__nome"></i><i class="ui-atrasado__etapa"></i><i class="ui-atrasado__valor"></i><i class="ui-atrasado__chance"></i><i class="ui-atrasado__provavel"></i><i class="ui-atrasado__data"></i><i class="ui-atrasado__responsavel"></i>`;

    return `<section class="ui ui-atrasados${X(d)}"${A({ largura: 1126, ...d })}><header class="ui-atrasados__cabeca"><h2 class="ui-atrasados__titulo">${esc(d.titulo)}</h2><div class="ui-atrasados__acoes">${n ? `<span class="ui-atrasados__quantos">${n} de 200</span>${botao({ texto: 'Atualizar data prevista', classe: 'ui-atrasados__atualizar' })}` : ''}${botao({ tipo: 'fantasma', tamanho: 'icone', icone: 'x' })}</div></header><div class="ui-atrasados__tabela"><div class="ui-atrasados__titulos">${c('caixa', caixa({ marcada: n > 0 && n === ls.length }))}${c('nome', 'Lead')}${c('etapa', 'Etapa')}${c('valor', 'Valor')}${c('chance', 'Probabilidade')}${c('provavel', 'Valor provável')}${c('data', 'Data prevista')}${c('responsavel', 'Responsável')}</div>${junta(
      ls,
      (l) =>
        `<div class="ui-atrasado${l.marcado ? ' ui-atrasado--marcado' : ''}">${c('caixa', caixa({ marcada: l.marcado }))}${c('nome', `<span class="ui-atrasado__lead">${esc(l.nome)}</span>`)}${c('etapa', esc(l.etapa))}${c('valor', dinheiro(l.valor))}${c('chance', esc(l.chance) + '%')}${c('provavel', dinheiro(l.provavel ?? Math.round(l.valor * l.chance) / 100))}${c('data', esc(l.data))}${c('responsavel', esc(l.responsavel))}</div>`,
    )}</div></section>`;
  };
  /** Diálogo "Atualizar data prevista". */
  const atualizarData = (o = {}) => {
    const d = { quantos: 3, data: '', ...o };

    return dialogo({
      titulo: 'Atualizar data prevista',
      id: d.id,
      classe: 'ui-atualizar-data ' + (d.classe || ''),
      largura: d.largura,
      estilo: d.estilo,
      conteudo:
        `<p class="ui-atualizar-data__texto">Mesma data prevista ${d.quantos === 1 ? 'no negócio selecionado' : `em ${esc(d.quantos)} oportunidades`}.</p>` +
        campo({
          rotulo: 'Data prevista',
          obrigatorio: true,
          tipo: 'data',
          valor: d.data || 'dd/mm/aaaa',
          estado: d.foco ? 'foco' : '',
          classe: 'ui-atualizar-data__data',
        }),
      rodape:
        cancelar() +
        botao({ texto: 'Atualizar data prevista', classe: 'ui-atualizar-data__salvar' }),
    });
  };

  /* ---------- roteiro 20: nota interna e transferência ---------- */
  /** Diálogo "Nota interna". colegas: nomes na lista do @; avisa: nomes já mencionados. */
  const notaInterna = (o = {}) => {
    const d = { texto: '', colegas: [], ativa: 0, avisa: [], ...o };

    return dialogo({
      titulo: 'Nota interna',
      subtitulo:
        'Só a equipe vê esta nota. Ela não é enviada ao cliente. Digite @ para avisar um colega.',
      id: d.id,
      classe: 'ui-nota ' + (d.classe || ''),
      largura: d.largura || 512,
      estilo: d.estilo,
      conteudo:
        `<div class="ui-nota__campo">` +
        campo({
          rotulo: 'Nota',
          tipo: 'area',
          valor: d.texto,
          dica: 'Escreva para a equipe… use @ para mencionar um colega',
          estado: d.foco ? 'foco' : '',
          cursor: !!d.foco,
          classe: 'ui-nota__texto',
        }) +
        (d.colegas.length
          ? `<div class="ui-nota__colegas">${d.colegas.map((n, i) => `<span class="ui-nota__colega${i === d.ativa ? ' ui-nota__colega--ativo' : ''}">@${esc(n)}</span>`).join('')}</div>`
          : '') +
        `<div class="ui-nota__pe"><span class="ui-nota__avisa">${d.avisa.length ? `Avisa: ${esc(d.avisa.join(', '))}` : 'O colega mencionado recebe um aviso no sino e abre esta conversa.'}</span> <span class="ui-nota__conta">${d.texto.length}/2000</span></div></div>`,
      rodape:
        cancelar() +
        botao({
          texto: 'Salvar nota',
          classe: 'ui-nota__salvar',
          estado: d.texto ? '' : 'desligado',
        }),
    });
  };
  /** A nota já salva, no meio da conversa. `minha: true` mostra "Editar". */
  const notaDaConversa = (o = {}) => {
    const d = {
      texto: 'Cliente pediu desconto de 5%. @Bianca Prado confere para mim?',
      quem: 'Camila Rocha',
      hora: '20:33',
      minha: false,
      ...o,
    };

    return `<div class="ui ui-nota-salva${X(d)}"${A(d)}><p class="ui-nota-salva__topo">${I('lock', 12)}<span class="ui-nota-salva__nome">Nota interna</span><span class="ui-nota-salva__quem-ve">· só a equipe vê</span></p><p class="ui-nota-salva__texto">${esc(d.texto)}</p><div class="ui-nota-salva__pe"><p class="ui-nota-salva__autor">${esc(d.quem)} · <span class="ui-nota-salva__hora">${esc(d.hora)}</span></p>${d.minha ? botao({ tipo: 'fantasma', tamanho: 'xs', texto: 'Editar' }) : ''}</div></div>`;
  };
  /** Diálogo "Transferir conversa". para: 'Bianca Prado · 4 de 15' ou, fora do ar, 'Bianca Prado · ausente · 4 de 15'. */
  const transferirConversa = (o = {}) => {
    const d = { para: '', nota: '', ...o };

    return dialogo({
      titulo: 'Transferir conversa',
      subtitulo: 'A conversa passa para a pessoa escolhida. Quem recebe vê a nota.',
      id: d.id,
      classe: 'ui-transferir ' + (d.classe || ''),
      largura: d.largura,
      estilo: d.estilo,
      conteudo:
        campo({
          rotulo: 'Transferir para',
          tipo: 'select',
          valor: d.para || 'Escolha uma pessoa',
          classe: 'ui-transferir__para',
        }) +
        `<div class="ui-transferir__bloco">${campo({ rotulo: 'Nota (opcional)', tipo: 'area', valor: d.nota, dica: 'Ex.: cliente quer proposta anual', estado: d.foco ? 'foco' : '', cursor: !!d.foco, classe: 'ui-transferir__nota' })}<span class="ui-transferir__conta">${d.nota.length}/500</span></div>`,
      rodape:
        cancelar() +
        botao({
          texto: 'Transferir conversa',
          classe: 'ui-transferir__enviar',
          estado: d.para ? '' : 'desligado',
        }),
    });
  };

  const UI = {
    dinheiro,
    iniciais,
    icone,
    botao,
    tecla,
    selo,
    etiqueta,
    avatar,
    caixa,
    radio,
    chave,
    campo,
    aviso,
    cursor,
    dialogo,
    janela,
    celular,
    abas,
    cartao,
    coluna,
    quadro,
    faixas,
    etapa,
    editorEtapas,
    corDaEtapa,
    etapaPainel,
    tarefa,
    tarefas,
    novaTarefa,
    painel,
    indicadores,
    evento,
    historico,
    alteracoes,
    orcamento,
    orcamentos,
    avisoTeto,
    orcamentoEditor,
    motivoPerda,
    previsaoNumeros,
    previsaoGrafico,
    acerto,
    acertoGrafico,
    busca,
    bolha,
    acontecimento,
    dia,
    respostasRapidas,
    compositor,
    rascunhoBot,
    sugestaoBot,
    conversa,
    conversaNaLista,
    passosImportacao,
    importarMapear,
    importarRevisar,
    importarResultado,
    formularioPublico,
    agendaPublica,
    linhaLead,
    listaLeads,
    barraSelecao,
    editarEmMassa,
    cnpj,
    regra,
    distribuicao,
    contato,
    permissoes,
    autonomia,
    cartaoEquipe,
    colunaEquipe,
    checklist,
    novoFunil,
    modeloFunil,
    novoGrupo,
    grupos,
    novaRegraDistribuicao,
    regrasDeCampo,
    novaRegraCampo,
    faltaPreencher,
    linkAgendamento,
    linkCriado,
    pendencias,
    pendencia,
    pendenciasLista,
    atualizarData,
    notaInterna,
    notaDaConversa,
    transferirConversa,
  };

  window.UI = UI;
})();
