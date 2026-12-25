/* global gsap */

/* Gerado de palco/marca.js e escrito para página comum: peças da marca, câmera e texto. */
(function () {
  /**
   * @file Marca Matiz em vetor: o símbolo vem do `public/favicon.svg` e a palavra foi traçada a partir
   * do logotipo oficial (`src/assets/brand/matiz-horizontal-light.png`), sem redesenho.
   */

  const PALAVRA =
    'M 1908 81 C 1897 82, 1885 85, 1882 87 C 1880 89, 1877 90, 1876 91 C 1875 92, 1870 96, 1865 101 C 1839 125, 1838 172, 1864 197 C 1873 206, 1874 207, 1883 212 C 1899 219, 1932 219, 1947 211 C 1963 203, 1977 188, 1981 174 C 1982 171, 1983 166, 1984 164 C 1986 156, 1985 139, 1982 128 C 1971 97, 1941 77, 1908 81 M 1537 149 C 1532 150, 1526 155, 1522 162 L 1520 166 1520 390 L 1520 614 1523 630 C 1525 639, 1527 648, 1527 649 C 1528 650, 1529 654, 1530 656 C 1530 659, 1533 666, 1536 672 C 1539 678, 1543 684, 1543 686 C 1548 696, 1562 713, 1571 721 C 1579 726, 1583 729, 1586 731 C 1587 731, 1589 733, 1591 734 C 1593 736, 1595 737, 1613 744 C 1617 746, 1628 749, 1637 751 C 1653 754, 1654 754, 1679 754 C 1706 755, 1707 754, 1735 748 C 1761 743, 1772 737, 1777 727 C 1779 723, 1779 723, 1778 717 C 1777 713, 1776 707, 1775 704 C 1774 700, 1773 694, 1772 692 C 1771 690, 1770 685, 1770 682 C 1769 678, 1768 673, 1767 670 C 1765 667, 1764 663, 1764 661 C 1763 656, 1756 648, 1752 647 C 1748 646, 1737 649, 1731 651 C 1721 656, 1676 657, 1667 651 C 1666 651, 1663 649, 1661 649 C 1648 643, 1634 622, 1631 602 C 1628 586, 1628 382, 1631 379 C 1632 377, 1636 377, 1691 377 L 1750 376 1756 371 C 1766 363, 1766 363, 1766 330 C 1766 297, 1765 297, 1757 289 L 1751 283 1692 283 C 1641 283, 1633 283, 1631 281 L 1629 280 1629 227 C 1629 172, 1629 167, 1624 160 C 1622 156, 1614 150, 1610 149 C 1605 148, 1543 148, 1537 149 M 287 275 C 283 276, 275 276, 269 277 C 263 278, 255 279, 251 280 C 247 281, 241 282, 239 283 C 228 285, 196 298, 190 303 C 188 305, 186 306, 185 306 C 181 308, 157 328, 150 336 C 142 345, 140 348, 132 360 C 126 370, 117 389, 111 405 C 104 427, 104 429, 100 450 L 98 468 98 596 L 98 724 100 730 C 107 745, 112 746, 154 746 C 190 746, 192 746, 199 739 C 206 731, 206 738, 205 605 C 205 522, 205 482, 206 478 C 207 474, 208 468, 208 464 C 209 452, 214 436, 218 428 C 219 427, 220 425, 221 424 C 230 404, 257 382, 276 378 C 291 375, 306 373, 312 374 C 329 376, 332 377, 345 382 C 369 392, 389 417, 397 445 C 397 448, 399 454, 400 457 C 401 462, 401 474, 402 594 C 403 743, 402 730, 410 739 C 416 746, 420 746, 458 746 C 495 745, 497 745, 504 738 C 511 731, 510 741, 511 599 C 511 474, 511 469, 513 461 C 514 456, 515 450, 515 448 C 518 430, 537 401, 552 392 C 554 391, 557 388, 559 387 C 561 386, 564 384, 568 383 C 593 374, 606 373, 630 376 C 668 381, 697 415, 704 462 C 705 471, 705 489, 706 600 C 706 727, 707 728, 709 732 C 711 738, 715 741, 722 744 C 727 745, 731 746, 762 746 L 798 746 802 743 C 805 741, 808 738, 810 735 L 814 729 815 617 C 815 510, 814 469, 812 454 C 812 450, 811 443, 810 438 C 809 432, 808 425, 807 421 C 806 418, 804 413, 803 410 C 802 403, 795 384, 794 381 C 793 380, 790 374, 788 369 C 775 343, 755 321, 730 304 C 726 302, 722 299, 721 298 C 719 297, 717 296, 715 295 C 714 295, 710 294, 708 292 C 699 287, 673 280, 660 278 C 622 273, 594 273, 568 280 C 562 282, 556 283, 555 283 C 553 283, 552 284, 550 284 C 549 285, 546 287, 543 288 C 539 288, 534 290, 531 292 C 528 294, 525 295, 525 295 C 524 295, 523 296, 522 297 C 521 297, 519 299, 516 301 C 514 302, 510 304, 508 306 C 505 308, 501 311, 498 313 C 490 319, 476 331, 469 340 C 461 349, 460 349, 454 342 C 443 327, 420 306, 406 300 C 404 299, 401 297, 400 297 C 390 291, 373 284, 366 283 C 364 282, 360 281, 358 281 C 353 279, 340 277, 323 275 C 313 274, 298 274, 287 275 M 1121 275 C 1120 275, 1113 276, 1106 276 C 1085 279, 1064 284, 1044 293 C 1034 297, 1023 303, 1021 304 C 1020 305, 1016 308, 1012 310 C 983 328, 964 348, 940 386 C 936 393, 925 415, 925 417 C 925 418, 924 421, 922 424 C 920 427, 919 432, 918 434 C 918 436, 917 440, 916 443 C 914 448, 911 464, 908 487 C 906 497, 907 536, 908 549 C 911 569, 918 598, 922 605 C 923 608, 924 610, 924 611 C 924 613, 936 638, 939 642 C 941 644, 942 646, 942 646 C 942 647, 944 650, 947 654 C 949 658, 952 662, 954 665 C 971 690, 1003 718, 1032 731 C 1034 732, 1038 734, 1040 735 C 1051 740, 1077 748, 1096 752 C 1118 756, 1156 757, 1168 753 C 1169 753, 1175 751, 1181 750 C 1199 747, 1232 735, 1242 728 C 1243 727, 1248 724, 1251 722 C 1261 715, 1279 700, 1282 695 C 1286 690, 1288 689, 1290 692 C 1292 693, 1292 695, 1292 710 C 1292 726, 1292 727, 1295 733 C 1298 739, 1299 740, 1304 742 L 1309 745 1342 746 C 1384 746, 1387 746, 1393 738 C 1395 735, 1397 731, 1398 728 C 1399 719, 1399 301, 1397 297 C 1395 293, 1390 288, 1385 285 C 1379 282, 1314 282, 1308 285 C 1296 290, 1293 298, 1292 322 C 1292 344, 1291 345, 1280 330 C 1275 325, 1258 311, 1250 306 C 1248 304, 1243 302, 1239 299 C 1229 293, 1208 284, 1201 283 C 1199 282, 1193 281, 1190 280 C 1176 276, 1128 272, 1121 275 M 2248 283 C 2097 283, 2082 284, 2080 285 C 2068 291, 2067 296, 2067 329 C 2067 363, 2069 367, 2082 374 L 2086 376 2188 377 C 2280 377, 2291 377, 2292 379 C 2293 381, 2292 383, 2287 390 C 2284 393, 2278 399, 2274 404 C 2271 409, 2265 416, 2261 420 C 2258 424, 2253 430, 2250 434 C 2248 437, 2243 443, 2240 446 C 2236 450, 2231 457, 2228 461 C 2225 465, 2219 472, 2216 476 C 2212 480, 2206 488, 2202 493 C 2199 497, 2192 506, 2187 511 C 2183 516, 2176 525, 2172 530 C 2164 540, 2160 545, 2146 563 C 2141 568, 2134 577, 2130 582 C 2127 586, 2122 592, 2120 595 C 2107 610, 2095 625, 2094 627 C 2093 628, 2089 633, 2085 638 C 2075 649, 2067 662, 2064 671 C 2061 678, 2061 679, 2061 700 C 2061 727, 2062 731, 2069 738 C 2072 741, 2075 743, 2077 744 C 2079 744, 2153 745, 2254 745 C 2447 746, 2435 746, 2442 739 C 2449 733, 2450 730, 2450 700 C 2450 669, 2449 667, 2442 660 C 2435 653, 2444 654, 2320 653 C 2226 653, 2208 653, 2207 652 C 2205 650, 2207 646, 2214 637 C 2217 634, 2223 627, 2226 623 C 2229 619, 2233 614, 2235 612 C 2238 609, 2244 601, 2253 589 C 2256 585, 2259 582, 2259 582 C 2260 581, 2273 566, 2274 564 C 2275 563, 2279 558, 2282 554 C 2285 550, 2291 542, 2295 537 C 2299 532, 2305 525, 2307 522 C 2310 519, 2316 512, 2320 507 C 2331 493, 2342 480, 2347 473 C 2349 471, 2354 465, 2358 461 C 2361 456, 2366 450, 2369 446 C 2372 442, 2378 435, 2382 430 C 2385 426, 2389 421, 2390 420 C 2392 418, 2394 415, 2396 413 C 2398 411, 2402 405, 2405 401 C 2423 381, 2434 364, 2437 356 C 2439 348, 2438 303, 2436 297 C 2434 290, 2425 283, 2417 283 C 2415 283, 2338 283, 2248 283 M 1874 286 C 1869 289, 1867 290, 1864 296 L 1861 302 1861 514 L 1861 726 1864 731 C 1867 738, 1873 743, 1880 745 C 1889 747, 1946 746, 1953 744 C 1961 742, 1966 736, 1968 728 C 1969 721, 1969 308, 1968 301 C 1967 295, 1963 290, 1956 286 L 1952 283 1916 283 L 1880 283 1874 286 M 1132 375 C 1130 376, 1124 377, 1119 378 C 1114 379, 1109 380, 1107 381 C 1105 382, 1102 383, 1100 383 C 1099 384, 1096 385, 1095 386 C 1093 387, 1090 389, 1088 390 C 1076 394, 1053 414, 1042 430 C 1033 442, 1025 456, 1025 459 C 1025 460, 1024 462, 1023 464 C 1021 468, 1020 474, 1015 494 C 1014 502, 1014 525, 1015 534 C 1017 546, 1021 563, 1023 567 C 1024 569, 1025 572, 1025 573 C 1025 578, 1038 599, 1048 611 C 1059 623, 1063 627, 1082 639 C 1087 643, 1099 648, 1104 649 C 1106 650, 1111 651, 1113 652 C 1126 657, 1175 657, 1194 651 C 1204 648, 1215 644, 1221 640 C 1224 638, 1229 635, 1232 633 C 1248 623, 1264 604, 1274 584 C 1281 570, 1285 560, 1286 552 C 1287 549, 1288 542, 1288 538 C 1291 527, 1291 502, 1288 492 C 1287 487, 1286 483, 1286 481 C 1286 477, 1279 456, 1276 452 C 1276 452, 1273 447, 1271 443 C 1268 438, 1265 432, 1263 430 C 1262 429, 1258 424, 1256 421 C 1251 416, 1245 409, 1231 398 C 1229 397, 1224 394, 1220 391 C 1215 389, 1211 387, 1210 386 C 1209 386, 1206 384, 1202 383 C 1199 382, 1195 380, 1192 380 C 1182 376, 1145 373, 1132 375';

  /** Símbolo: três colunas e o ponto de cor. `fundo: null` deixa só as colunas. */
  function simbolo({
    tamanho = 160,
    fundo = '#0f1b33',
    barras = '#ffffff',
    ponto = '#2d5bff',
  } = {}) {
    return `<svg class="simbolo" width="${tamanho}" height="${tamanho}" viewBox="4 4 56 56">
    ${fundo ? `<rect x="4" y="4" width="56" height="56" rx="16" fill="${fundo}"/>` : ''}
    <rect class="barra" x="14" y="15" width="9.5" height="34" rx="4.75" fill="${barras}"/>
    <rect class="barra" x="27.25" y="23" width="9.5" height="26" rx="4.75" fill="${barras}"/>
    <rect class="barra" x="40.5" y="30" width="9.5" height="19" rx="4.75" fill="${barras}"/>
    <circle class="ponto" cx="45.25" cy="20.25" r="5" fill="${ponto}"/>
  </svg>`;
  }

  /** Só a palavra "matiz". */
  function palavra({ altura = 90, cor = '#0f1b33' } = {}) {
    return `<svg class="palavra" height="${altura}" viewBox="60 60 2400 740"><path fill="${cor}" fill-rule="evenodd" d="${PALAVRA}"/></svg>`;
  }

  /** Logotipo horizontal, com o respiro do guia. */
  function logotipo({ altura = 120, escuro = false, ponto } = {}) {
    const cor = escuro ? '#ffffff' : '#0f1b33';
    const partes = escuro
      ? { fundo: '#ffffff', barras: '#0f1b33', ponto: ponto ?? '#2d5bff' }
      : { ponto: ponto ?? '#2d5bff' };

    return `<span class="logotipo" style="display:inline-flex;align-items:center;gap:${altura * 0.2}px">${simbolo({ tamanho: altura, ...partes })}${palavra({ altura: altura * 0.62, cor })}</span>`;
  }

  /** Quebra o texto em palavras. `*trecho*` vira destaque (`<b>`); `janela` recorta para subir de baixo. */
  function palavras(alvo, { janela = false, ponto = true } = {}) {
    const el = typeof alvo === 'string' ? document.querySelector(alvo) : alvo;
    const saida = [];
    let forte = false;
    const linhas = el.textContent.trim().split(/\s*\|\s*/);

    el.textContent = '';

    linhas.forEach((linha, n) => {
      if (n) {
        el.append(document.createElement('br'));
      }

      linha.split(/\s+/).forEach((bruta, i, todas) => {
        let palavra = bruta;

        if (/^[“‘(]*\*/.test(palavra)) {
          forte = true;
          palavra = palavra.replace('*', '');
        }

        const fecha = /\*[.,?!:;”’)]*$/.test(palavra);

        palavra = palavra.replace(/\*(?=[.,?!:;”’)]*$)/, '');

        const p = document.createElement(forte ? 'b' : 'span');

        p.className = 'mz-p';
        p.style.fontWeight = 'inherit';

        if (forte) {
          p.style.color = 'var(--destaque, var(--azul))';
        }

        p.textContent = palavra;

        if (fecha) {
          forte = false;
        }

        if (janela) {
          const j = document.createElement('span');

          j.className = 'mz-janela';
          j.append(p);
          el.append(j);
        } else {
          el.append(p);
        }

        if (i < todas.length - 1) {
          el.append(' ');
        }

        saida.push(p);
      });
    });

    // Assinatura da marca: o ponto final da frase é o ponto colorido do logotipo.
    const fim = saida[saida.length - 1];

    if (ponto && /\.[”’"]?$/.test(fim.textContent)) {
      const [, antes, aspa] = fim.textContent.match(/^(.*)\.([”’"]?)$/);

      fim.textContent = antes;

      const bola = document.createElement('i');

      bola.className = 'mz-ponto';
      fim.append(bola, aspa);
    }

    return saida;
  }

  /**
   * Prende uma tomada à sua `.tela`. HTML esperado:
   *   <div class="tela" id="t1" style="left:..;top:..;width:..;height:.."><div class="filme">
   *     <video id="t1v" class="clip" src="assets/tomadas/x.mp4" data-start=".." data-duration=".." muted playsinline></video></div></div>
   * `camera(em, dur, foco, {folga, ease, ancora})`: foco é uma marca, {x,y,w,h} ou 'tudo'.
   * `ponto(marca, camera)` devolve a caixa em px do quadro, na posição atual da câmera.
   */
  function tela(tl, seletor, nome, { foco = 'tudo', folga = 1.2 } = {}) {
    const el = document.querySelector(seletor);
    const filme = el.querySelector('.filme');
    const dados = window.TOMADAS[nome];

    if (!dados) {
      throw new Error('Tomada ' + nome + ' ausente em assets/tomadas.js');
    }

    const L = parseFloat(el.style.width),
      A = parseFloat(el.style.height);

    filme.style.width = dados.largura + 'px';
    filme.style.height = dados.altura + 'px';

    const cheio = Math.max(L / dados.largura, A / dados.altura);
    const caixa = (alvo) => {
      if (!alvo || alvo === 'tudo') {
        return { x: 0, y: 0, w: dados.largura, h: dados.altura };
      }

      if (typeof alvo !== 'string') {
        return alvo;
      }

      if (!dados.marcas[alvo]) {
        throw new Error(nome + ' sem a marca ' + alvo + ': ' + Object.keys(dados.marcas));
      }

      return dados.marcas[alvo];
    };
    const enquadrar = (alvo, f, ancora = [0.5, 0.5]) => {
      const c = caixa(alvo);
      const z =
        !alvo || alvo === 'tudo' ? cheio : Math.max(cheio, Math.min(L / (c.w * f), A / (c.h * f)));
      const limite = (v, min) => Math.min(0, Math.max(min, v));

      return {
        scale: z,
        x: limite(L * ancora[0] - (c.x + c.w / 2) * z, L - dados.largura * z),
        y: limite(A * ancora[1] - (c.y + c.h / 2) * z, A - dados.altura * z),
      };
    };
    let atual = enquadrar(foco, folga);

    gsap.set(filme, atual);

    return {
      el,
      filme,
      dados,
      camera(em, dur, alvo, { folga: f = 1.2, ease = 'power3.inOut', ancora } = {}) {
        const de = atual;

        atual = enquadrar(alvo, f, ancora);
        tl.fromTo(filme, de, { ...atual, duration: dur, ease, immediateRender: false }, em);
      },
      ponto(alvo) {
        const c = caixa(alvo);

        return {
          x: parseFloat(el.style.left) + atual.x + c.x * atual.scale,
          y: parseFloat(el.style.top) + atual.y + c.y * atual.scale,
          w: c.w * atual.scale,
          h: c.h * atual.scale,
        };
      },
    };
  }

  /** Sorteio com semente, no lugar de Math.random. */
  function sorteio(semente) {
    let s = semente >>> 0;

    return () => {
      s = (s + 0x6d2b79f5) >>> 0;

      let t = Math.imul(s ^ (s >>> 15), 1 | s);

      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Coloca o logotipo em todo `[data-logo]` (claro|escuro|simbolo). */
  function logos() {
    document.querySelectorAll('[data-logo]').forEach((el) => {
      const altura = Number(el.dataset.altura || 120),
        ponto = el.dataset.ponto;

      el.innerHTML =
        el.dataset.logo === 'simbolo'
          ? simbolo({ tamanho: altura, ...(ponto && { ponto }) })
          : logotipo({ altura, escuro: el.dataset.logo === 'escuro', ponto });
    });
  }

  window.MZ = { simbolo, palavra, logotipo, palavras, tela, sorteio, logos };
})();
