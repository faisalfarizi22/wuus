const paths = {
  sofa: '<path d="M5 10V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2M4 18v2m16-2v2M3 10a2 2 0 0 0-1 2v4a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-4a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-3-2Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  sunset: '<path d="M3 17h18M5 20h14M7 17a5 5 0 0 1 10 0M3 11l1.6 1M21 11l-1.6 1M12 2v7m-3-3 3 3 3-3"/>',
  sunrise: '<path d="M3 17h18M5 20h14M7 17a5 5 0 0 1 10 0M3 11l1.6 1M21 11l-1.6 1M12 2v7m-3-4 3-3 3 3"/>',
  moon: '<path d="M20.9 13.3A9 9 0 1 1 10.6 3a7.8 7.8 0 0 0 10.3 10.3Z"/>',
  bulb: '<path d="M9.5 18h5m-4 3h3M9 15c0-3-3-3-3-7a6 6 0 1 1 12 0c0 4-3 4-3 7Z"/>',
  window: '<rect x="4" y="3" width="16" height="17" rx="1"/><path d="M12 3v17M4 8h16M2 21h20"/>',
  pin: '<path d="M20 10c0 5.6-8 12-8 12S4 15.6 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.75"/>',
  help: '<circle cx="12" cy="12" r="9.4"/><path d="M9.3 9.4a2.8 2.8 0 1 1 4.1 2.48c-1.21.59-1.4 1.14-1.4 2.12M12 17h.01"/>',
  mute: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m0-6-6 6"/>',
  sound: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  exit: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  door: '<path d="M3 20h18M6 20V4h11v16m-11 0 8 2V6L6 4M11 13h.05"/>',
  home: '<path d="m2.5 11 9.5-8 9.5 8M5 9v12h5v-7h4v7h5V9"/>',
  left: '<path d="m14.5 5.5-6 6.5 6 6.5"/>',
  right: '<path d="m9.5 5.5 6 6.5-6 6.5"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="m4 14 2-5 5-1 4 5 4 1m-8-6-1 6 4 3 1.5 5m-5.5-8-1 4-4 4"/>',
  play: '<path d="M6.5 4.5a1 1 0 0 1 1.5-.8l12 7.5a1 1 0 0 1 0 1.6L8 20.3a1 1 0 0 1-1.5-.8Z"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3.4"/>',
  info: '<circle cx="12" cy="12" r="9.3"/><path d="M12 11v5m0-9v.15" stroke-width="2.2"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
};
export const icon = (n) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  paths[n] +
  "</svg>";
export const $ = (n) => document.querySelector(n);
export const names = ["Tampak Depan", "Ruang Tamu", "Kamar Utama", "Kamar Kedua", "Dapur", "Kamar Mandi"];
export const naraRooms = [...names, "Balkon"];
export function plan(t, small = false, here = 0) {
  if (t === 72) {
    const up = here === 2 || here === 3 || here === 6;
    const planFloor = (second) => {
      let drawing = second
        ? "M3 0V1.82M3 2.77V3.23M3 4.18V6M3 3H6M1.33 1.14V6"
        : "M3 3.1V5.09M4.56 0V1.84H4.7M5.54 1.84H6M1.33 1.14V5";
      const rooms = second
        ? [
            [4.5, 4.5, 2],
            [4.5, 1.5, 3],
            [4.52, 6.92, 6],
          ]
        : [
            [3.94, 4.56, 1],
            [3.62, 0.92, 4],
            [5.27, 0.92, 5],
            [3.55, 6.68, 0],
          ];
      return (
        '<svg class="plan" aria-hidden="true" viewBox="-.2 -.2 6.4 8.2"><rect width="6" height="6" fill="' +
        (small ? "#101a2d88" : "#f2e9d6") +
        '" stroke="currentColor" stroke-width=".08"/><path d="' +
        (second ? "M3.21 6V7.82H5.84V6 " : "") +
        drawing +
        '" fill="none" stroke="currentColor" stroke-width=".08"/>' +
        Array.from(
          { length: 18 },
          (_, j) =>
            '<path d="M.15 ' + (1.17 + j * 0.214) + 'h1.15" stroke="currentColor" stroke-width=".03"/>',
        ).join("") +
        (small
          ? '<g id="marker"><path d="M0 .1L-1 -1.7H1Z" fill="#ffd89577"/><circle r=".23" fill="#f7bd5c" stroke="white" stroke-width=".09"/></g>'
          : rooms
              .map(
                ([x, y, i]) =>
                  `<g data-room="${i}" transform="translate(${x} ${y})">
                    <title>${naraRooms[i]}</title>
                    <circle r=".56" fill="${here === i ? "#ffce71" : "#fcfaf3"}" stroke="#364c3a" stroke-width=".045"/>
                    <text fill="#213549" font-size=".63" font-weight="800" y=".22" text-anchor="middle">${i + 1}</text>
                  </g>`,
              )
              .join("")) +
        "</svg>"
      );
    };
    return small
      ? planFloor(up)
      : '<div class="floors"><div>Lantai 1' +
          planFloor(false) +
          "</div><div>Lantai 2" +
          planFloor(true) +
          "</div></div>";
  }
  const D = t === 36 ? 6 : 5,
    B = D / 2,
    Y = D - 1.84,
    L = small ? 1.42 : 3.15;
  let a = "",
    b = "";
  function rect(x, z, w, h, fill = "none", sw = 0.026, r = 0.02) {
    return (
      '<rect x="' +
      x +
      '" y="' +
      (D - z - h) +
      '" width="' +
      w +
      '" height="' +
      h +
      '" rx="' +
      r +
      '" stroke-width="' +
      sw +
      '" fill="' +
      fill +
      '"/>'
    );
  }
  const box = (...r) => {
    a += rect(...r);
  };
  function seg(x, z, X, Z, w = 0.1) {
    a += '<path d="M' + x + " " + (D - z) + "L" + X + " " + (D - Z) + '" stroke-width="' + w + '"/>';
  }
  let areas = [
    [0, -L, 6, L],
    [3, 0, 3, Y],
    [0, 0, 3, B],
    [0, B, 3, B],
    [3, Y, 1.56, 1.84],
    [4.56, Y, 1.44, 1.84],
  ];
  for (let i = 0; i < areas.length; i++)
    box(...areas[i], small ? "#14211b62" : here === i ? "#dbe6ca" : "#e8eae2", 0.02);
  box(4.33, -L, 1.67, L, small ? "#eefad655" : "#a6b78d");
  for (let i = 0; i < 2; i++) {
    let z = i === 0 ? B * 0.445 : D - B * 0.44,
      w = (i ? 0.217 : 0.26) * D;
    box(0.14, z - w / 2, 2.094, w);
    box(0.9, z - w / 2, 1.334, w, small ? "#ffffff38" : "#d0bd9f");
    for (let j of [-1, 1]) box(0.26, z + j * w * 0.239 - w * 0.21, 0.45, w * 0.42, "none", 0.027, 0.074);
    box(2.45, i ? D - 1 : 0, 0.46, 0.977);
    box(0.106, z + (i ? -w / 2 - 0.45 : w / 2 + 0.03), 0.464, 0.412);
  }
  let w = t === 36 ? 2.12 : 1.89;
  box(5.086, 0.53, 0.81, w, "none", 0.028, 0.095);
  for (let j = 0; j < 2; j++)
    box(5.114, 0.656 + (j * (w - 0.24)) / 2, 0.544, (w - 0.259) / 2, "none", 0.025, 0.048);
  box(3.1, 0.119, 0.233, B - 1.335);
  box(4.139, w * 0.5 + 0.198, 0.652, 0.652, "none", 0.024, 0.322);
  box(3.05, D - 0.659, 1.474, 0.598);
  box(3.187, D - 0.552, 0.47, 0.36);
  for (let j of [0.95, 1.246]) box(3 + j, D - 0.46, 0.231, 0.22, "none", 0.025, 0.104);
  box(5.364, D - 0.735, 0.443, 0.68, "none", 0.025, 0.196);
  box(5.529, Y + 0.213, 0.38, 0.382);
  seg(0, 0, 3.09, 0);
  seg(4.05, 0, 6, 0);
  seg(0, D, 6, D);
  seg(0, 0, 0, D);
  seg(6, 0, 6, D);
  seg(0, B, 3, B);
  seg(3, 0, 3, B - 1.18);
  seg(3, B - 0.23, 3, B + 0.23);
  seg(3, B + 1.18, 3, D);
  seg(4.56, Y, 4.56, D);
  seg(5.524, Y, 6, Y);
  seg(4.56, Y, 4.74, Y);
  if (!small) {
    let positions = [
      [2.81, -1.51],
      [4.34, B - 0.02],
      [1.45, B * 0.47],
      [1.45, B * 1.52],
      [3.76, D - 1.04],
      [5.23, D - 1.04],
    ];
    positions.forEach(([x, z], i) => {
      let label = ["Teras", "Ruang tamu", "Kamar utama", "Kamar kedua", "Dapur", "K. mandi"][i];
      let w = label.length * 0.103 + 0.27;
      b +=
        '<g data-room="' +
        i +
        '" stroke="none" transform="translate(' +
        x +
        " " +
        (D - z) +
        ')"><rect x="' +
        -w / 2 +
        '" y="-.233" rx=".105" width="' +
        w +
        '" height=".466" fill="#fffffff2"/><text x="0" y=".059" font-size=".18" fill="#223125" text-anchor="middle" font-weight="800">' +
        label +
        "</text></g>";
    });
  }
  return (
    '<svg class="plan" aria-hidden="true" viewBox="-.15 -.15 6.3 ' +
    (D + L + 0.3) +
    '" fill="none" stroke="' +
    (small ? "#ffffffef" : "#455443") +
    '" stroke-linecap="square">' +
    a +
    b +
    (small
      ? '<g id="marker" stroke="none"><path d="M0 .01-1.1-1.96h2.2Z" fill="#dcff9277"/><circle r=".46" fill="#d5f58950"/><circle r=".25" fill="#d6ff85" stroke="white" stroke-width=".089"/></g>'
      : "") +
    "</svg>"
  );
}
export function typeLabel(t) {
  return t === 72 ? "Tipe 72 · 72 m²" : "Tipe " + t + "/" + t * 2;
}
export function content(panel, t, r) {
  const label = t === 72 ? "Tipe 72 · Dua lantai" : typeLabel(t);
  const list = (arr) =>
    "<dl>" + arr.map(([a, b]) => "<dt>" + a + "</dt><dd>" + b + "</dd>").join("") + "</dl>";
  let head = '<div class="kicker">Contoh desain</div>';
  if (panel === "help")
    return (
      head +
      "<h2>Panduan tur</h2>" +
      list([
        [
          "Berjalan",
          "Gunakan W A S D atau tombol panah atas dan bawah. Di layar sentuh, geser joystick kiri.",
        ],
        [
          "Melihat sekitar",
          "Seret layar dengan mouse atau jari. Tombol panah kiri dan kanan juga bisa digunakan.",
        ],
        [
          "Mode bebas",
          "Tekan F untuk mengarahkan pandangan dengan mouse tanpa menyeret. Tekan Esc untuk melepas kursor.",
        ],
        [
          "Duduk",
          "Di ruang tamu, ketuk sofa atau tekan E untuk duduk. Tekan E lagi atau pilih Berdiri untuk kembali.",
        ],
        [
          "Suasana",
          "Gunakan ikon waktu di kanan atas untuk mengubah cahaya, menyalakan lampu atau membuka jendela ruang tamu.",
        ],
        ["Mendekat", "Ketuk lantai di arah tujuan. Pintu depan terbuka saat Anda mendekat."],
        ...(t === 72
          ? [
              [
                "Lantai dua",
                "Naik tangga di kiri pintu masuk. Dari kamar utama, keluar ke balkon dan pilih Duduk di balkon untuk melihat pemandangan.",
              ],
            ]
          : []),
        ["Pindah ruang", "Pilih ruang di denah atau tekan tombol di bawah nama ruangan."],
        [
          "Tur otomatis",
          "Gerakkan kursor untuk menampilkan kontrol. Tekan spasi untuk menjeda. Bergerak atau seret layar untuk mengambil alih kamera.",
        ],
        ["Kembali", "Tekan Esc atau pilih Tampilan Awal."],
      ]) +
      '<button class="modalaction" id="got">Mengerti</button>'
    );
  if (panel === "map")
    return (
      '<div class="kicker">' +
      label +
      "</div><h2>Denah rumah</h2><p>Pilih ruang untuk berpindah ke sana.</p>" +
      plan(t, false, r) +
      '<div class="roomlist">' +
      (t === 72 ? naraRooms : names)
        .map(
          (n, i) =>
            '<button data-room="' +
            i +
            '" class="' +
            (i === r ? "current" : "") +
            '">' +
            (t === 72 ? '<span aria-hidden="true">' + (i + 1) + "</span>" : "") +
            n +
            "</button>",
        )
        .join("") +
      '</div><p class="note">Denah ilustratif, tidak berskala.</p>'
    );
  return (
    head +
    "<h2>" +
    label +
    "</h2>" +
    list([
      ["Luas bangunan", t + " m²"],
      ...(t === 72
        ? [
            ["Lantai 1", "Ruang tamu, dapur, kamar mandi dan tangga"],
            ["Lantai 2", "Dua kamar tidur dan balkon di kamar utama"],
          ]
        : [
            ["Luas tanah", t * 2 + " m²"],
            ["Lantai", "1"],
            ["Ruang", "2 kamar tidur, ruang tamu, dapur dan kamar mandi"],
          ]),
    ]) +
    '<p class="note">Ilustrasi tata ruang dan perabot.</p><button class="modalaction" id="showplan">Lihat denah</button>'
  );
}
export { ambience } from "./audio.js";
