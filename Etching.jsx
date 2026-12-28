import React from "react";
export function Etching({ id }) {
  const box = (x, y, s = 1) => (
    <g transform={"translate(" + x + "," + y + ") scale(" + s + ")"}>
      <path className="light" d="M0 0l25 -13 25 13 -25 13Z" />
      <path className="mid" d="M0 0v28l25 13V13Z" />
      <path className="dark" d="M50 0v28L25 41V13Z" />
    </g>
  );
  const sheet = (y, t) => (
    <path className={t} d={"M18 " + y + "l48 -22 48 22 -48 23Z"} />
  );
  const film = (x, y, rot) => (
    <g transform={"translate(" + x + "," + y + ") rotate(" + rot + " 31 22)"}>
      <rect width="62" height="45" rx="4" className="mid" />
      <path d="M0 8H62M0 37H62" />
      {[6, 17, 28, 39, 50].map((a) => (
        <path key={a} d={"M" + a + " 4h5m-5 37h5"} />
      ))}
      <path className="light" d="M25 14l15 8 -15 9Z" />
    </g>
  );
  const page = (
    <>
      <path className="light" d="M32 16H83L99 32V89H32Z" />
      <path className="mid" d="M83 16V32H99" />
      <path d="M45 32h24M45 42h38M45 52h36M45 62h20" />
    </>
  );
  const pic = (
    <>
      <rect x="20" y="19" width="85" height="60" rx="4" className="light" />
      <circle cx="46" cy="38" r="7" className="mid" />
      <path className="mid" d="M21 71l22 -19 10 9 22 -25 29 31v10H21Z" />
    </>
  );
  const lens = (x, y) => (
    <g transform={"translate(" + x + "," + y + ")"}>
      <path d="M15 14l18 19" strokeWidth="8" />
      <circle r="22" className="light" />
      <circle r="16" className="mid" />
      <path d="M-10 0Q-10 -10 0 -10" stroke="var(--paper)" strokeWidth="3" />
    </g>
  );
  const star = (x, y, z) => (
    <path
      className="mid"
      transform={"translate(" + x + "," + y + ") scale(" + z + ")"}
      d="M0 -25Q3 -4 23 0Q3 4 0 25Q-3 4 -23 0Q-3 -4 0 -25Z"
    />
  );
  const body = [
    <>
      <path
        d="M5 62L65 33 127 62 67 94Z M35 48l62 30 M96 48L35 78 M65 33V4"
        strokeDasharray="3 4"
      />
      {box(31, 40, 1.04)}
      {box(74, 58, 0.65)}
      <path d="M96 31l18 -10m-9 -3 9 3 -2 9M41 23V9m-5 6 5 -6 5 6" />
    </>,
    <>
      <path
        d="M10 72C56 101 137 65 117 39C110 29 94 26 78 27"
        strokeDasharray="4 5"
      />
      <path d="m105 56 13 -9 4 14" />
      <g transform="rotate(-12 59 49)">
        <rect x="21" y="35" width="58" height="39" rx="7" className="mid" />
        <path className="dark" d="M79 44l23 -10v40L79 64Z" />
        <circle cx="37" cy="23" r="14" className="light" />
        <circle cx="66" cy="20" r="16" className="mid" />
        <circle cx="37" cy="23" r="4" />
        <circle cx="66" cy="20" r="5" />
        <path d="M44 45l15 9 -15 10Z" className="light" />
      </g>
    </>,
    <>
      {film(17, 16, -10)}
      {film(43, 34, 8)}
      {lens(80, 60)}
    </>,
    <>
      {film(48, 18, 9)}
      {film(14, 30, -7)}
      <path d="M23 88H113M88 70V96" />
      <path className="dark" d="M82 66h12l-6 8Z" />
    </>,
    <>
      {sheet(68, "dark")}
      {sheet(49, "mid")}
      {sheet(30, "light")}
      <path className="dark" d="M72 32l24 8 -8 4 12 12 -6 5 -11 -12 -4 8Z" />
    </>,
    <>
      {pic}
      <path d="M14 91Q27 77 46 88Q62 96 73 82" strokeWidth="3" />
      <path className="dark" d="M61 83q13 1 13 -18l14 6q-8 15 -27 12Z" />
      <path className="light" d="M74 65L111 6q8 -3 6 7L88 71Z" />
    </>,
    <>
      {pic}
      {star(92, 30, 1.13)}
      {star(113, 56, 0.48)}
      {star(65, 13, 0.41)}
    </>,
    <>
      {pic}
      {lens(82, 57)}
    </>,
    <>
      <rect className="mid" x="13" y="18" width="68" height="71" rx="5" />
      <rect className="light" x="22" y="28" width="50" height="31" />
      <path d="M32 53V38H54V53M60 53V32M22 72H44" />
      {[0, 24, 50].map((n, i) => (
        <g key={n} transform={"rotate(" + n + " 89 80)"}>
          <rect
            className={["dark", "mid", "light"][i]}
            x="75"
            y="12"
            height="78"
            width="22"
            rx="3"
          />
          <path d="M75 31h22M75 49h22M75 67h22" />
        </g>
      ))}
      <circle cx="86" cy="79" r="3" />
    </>,
    <>
      {pic}
      <path d="M48 20V79M77 20V79M21 40H104M21 59H104" strokeDasharray="3 3" />
      <path
        d="M11 29V10H33M94 10H115V29M11 70V89H33M94 89H115V70"
        strokeWidth="4"
      />
    </>,
    <>
      <path d="M14 86H118" />
      <path
        className="mid"
        d="M25 84c-19 -38 19 -29 11 -59h23C51 55 89 46 69 84Z"
      />
      <path d="M48 25Q42 15 31 10M49 24Q59 4 67 6" />
      <ellipse cx="47" cy="25" rx="12" ry="3" className="light" />
      <rect x="76" y="56" width="28" height="29" rx="3" className="light" />
      <path className="dark" d="M70 55l14 -34H96l15 34Z" />
    </>,
    <>
      <path className="mid" d="M11 42L119 9 82 91 57 61 34 76 35 53Z" />
      <path className="light" d="M35 53L119 9 57 61 34 76Z" />
      <path d="M14 62H5M35 88H17M65 82H52" />
    </>,
    <>
      {box(28, 33, 1.37)}
      <path d="M62 12v41m-10 -11 10 11 10 -11" strokeWidth="5" />
    </>,
    <>
      {box(16, 35, 0.68)}
      {box(46, 21, 0.68)}
      {box(46, 55, 0.68)}
      {lens(83, 49)}
    </>,
    <>
      {page}
      <path
        d="M15 68H70m-9 -9 9 9 -9 9M117 83H79m10 -10 -10 10 10 9"
        strokeWidth="4"
      />
    </>,
  ][id];
  return (
    <svg
      viewBox="0 0 132 102"
      preserveAspectRatio="xMidYMax meet"
      className="art"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {body}
    </svg>
  );
}
