const paths = {
  guided:
    '<path fill="#86d9ac" d="M12 7Q8 4 2 5v14q6-1 10 2Z"/><path fill="#fff" d="M12 7q4-3 10-2v14q-6-1-10 2Z"/><path d="M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
  recognition:
    '<path fill="#fff" d="M1 12q11-16 22 0-11 16-22 0Z"/><circle fill="#bfa5fb" cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  mixed:
    '<path stroke-width="2.2" d="M3 6h2q3 0 6 5l2 3q2 4 5 4h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m5-7q1-2 4-2h3m-3-3 3 3-3 3"/>',
  arithmetic:
    '<rect fill="#ffd18b" x="4" y="2" width="16" height="20" rx="3"/><rect fill="white" x="7.5" y="5.5" width="9" height="4" rx="1"/><path stroke-width="2" d="M8 13h.1m3.9 0h.1m3.9 0h.1M8 17h.1m3.9 0h.1m3.9 0h.1"/>',
  assessment:
    '<rect fill="#fff" x="4" y="4" width="16" height="18" rx="3"/><rect fill="#ffa9a5" x="8" y="2" width="8" height="5" rx="1.6"/><path stroke-width="2.2" d="m8 14 3 3 5-6"/>',
  code: '<path stroke-width="2.2" d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  go: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  practice:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  progress: '<path stroke-width="3" d="M5 20V10m7 10V4m7 16v-7"/>',
  flame:
    '<path fill="#ff8035" stroke="#ee6725" d="M10 2Q20 7 20 14a8 8 0 1 1-16 0q0-4 4-8l1 5q4-3 1-9Z"/><path fill="#ffdf66" stroke="none" d="M13 12q6 7-1 9-6-1-2-7l1 2Z"/>',
  bolt: '<path fill="#ffca35" stroke="#e9a110" d="M14 2 4 14h7l-1 8 10-13h-7Z"/>',
  trophy:
    '<path d="M8 21h8m-4 0v-6M6 6H2q0 6 6 6m10-6h4q0 6-6 6"/><path d="M6 3h12q0 12-6 12T6 3Z" fill="#ffce53"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  play: '<path fill="currentColor" d="M6 4q0-1 1-.5l13 8q1 .5 0 1l-13 8Q6 21 6 20Z"/>',
  tune: '<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>',
  settings:
    '<path d="m10 2-.7 2.3-2 .9L5 4.4l-2.4 4 1.8 1.7v3.8l-1.8 1.7 2.4 4 2.3-.8 2 .9L10 22h4l.7-2.3 2-.9 2.3.8 2.4-4-1.8-1.7v-3.8l1.8-1.7-2.4-4-2.3.8-2-.9L14 2Z"/><circle cx="12" cy="12" r="3.4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path stroke-width="2.5" d="m4 12 5 5L20 6"/>',
};
export const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
