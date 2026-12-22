import { config as c } from './config/experience'
export function Invitation({ start }: { start: () => void }) {
  return (
    <button className="invitation" onClick={start}>
      <span className="dedication">
        <span className="ornament">
          <svg
            viewBox="0 0 70 80"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M35 42Q41 56 30 76M37 61Q46 48 56 49Q48 61 37 61M37 61Q48 54 50 54M36 66Q21 64 15 51Q32 52 36 66L23 57M35 44Q23 46 16 34L26 38M35 44Q47 45 54 34L46 36" />
            <path d="M35 43Q17 38 15 18Q34 24 41 34Q41 39 35 43M24 22Q22 13 31 8Q39 3 48 12Q55 16 50 24M35 28Q42 19 56 17Q54 36 35 43M26 23Q25 15 42 11Q49 12 45 20M29 24Q33 14 43 16L38 24M22 20Q18 7 33 8M30 10Q23 3 47 8L49 13M22 27Q28 35 35 37" />
          </svg>
        </span>
        <span className="sentence">
          {c.intro[0]}
          <em>{c.intro[1]}</em>
        </span>
        <span className="beacon">
          <i />
        </span>
        <span className="call">
          {c.invite} <span>♡</span>
        </span>
      </span>
      <time className="date" dateTime={c.date}>{c.day}</time>
    </button>
  )
}
