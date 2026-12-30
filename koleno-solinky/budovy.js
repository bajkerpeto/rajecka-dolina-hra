// Žilina, Solinky: budovy v tomto priečinku robí kolenomatej7-afk (návod je v NAVOD.md)
// Pumpy na Solinkách už stoja v ../pumpy4.js, tie sem nepatria.
(() => {
  const { pridaj } = STAV;

  // Jednoduchý dom podľa skutočného pôdorysu z mapy. Všetky údaje sú nepovinné:
  // az = kam pozerá priečelie (0 sever, 90 východ, 180 juh, 270 západ), n = počet podlaží, v = výška podlažia v metroch,
  // k = farba steny, roz = rozstup okien, ram = farba rámov, str = farba strechy, vs = výška strechy (0 = plochá), t = nápis, tk = farba nápisu
  const dom = (o = {}) => K => {
    const y = K.y + .1, n = o.n || 2, v = o.v || 3, F = K.F(K.az(o.az || 0)), ok = { w: 1.3, h: 1.5, s: .9, pr: [2, 1], ram: o.ram || '#fbfbf9', par: '#d9d8d3', zal: .4 };
    K.obv(y, { k: o.k || '#efe3bd', soc: [.5, '#8a857c'], pod: Array.from({ length: n }, () => ({ v, roz: o.roz || 3, ok })) });
    const h = y + n * v, vs = o.vs ?? 2.6; if (vs) { K.rims(K.p, h, '#f4f1e8', .8); K.mans(K.p, h, [[vs, vs * 1.1]], 'sk', o.str || '#7a3527') } else { K.ploch(K.p, h, 'dl', '#9b9a96'); K.atika(K.p, h, .4, o.k || '#efe3bd') }
    STAV.vchod(K, F, F.l / 2, y, { w: 1.6, h: 2.4 }); if (o.t) K.pis(F, F.l / 2, y + v + .35, .12, .5, o.t, { k: o.tk || '#23406e', em: .4 });
  };

  // Nová budova = jeden riadok: krátky názov bez medzier (začni ho solinky-), zemepisná šírka, dĺžka (stred domu z mapy) a vzhľad.
  // Panelák má veľa podlaží a plochú strechu (vs: 0):
  // pridaj('solinky-panelak-1', 49.2050, 18.7450, dom({ az: 180, n: 8, v: 2.8, k: '#e8e2d2', vs: 0 }));
})();
