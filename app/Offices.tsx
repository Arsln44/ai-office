import { useEffect, useState } from "react";
import { themes, previewTheme } from "./look";
import { switchOffice } from "./studio";
export function Offices() {
  const [open, set] = useState(false);
  useEffect(() => () => previewTheme.setState({ id: "" }), []);
  function show(id = "") {
    previewTheme.setState({ id });
  }
  return (
    <div className="offices">
      <button
        type="button"
        onClick={() => {
          show();
          set(!open);
        }}
      >
        {open ? "Close gallery" : "Ofis seç"}
      </button>
      {open && (
        <div className="officeCards" onMouseLeave={() => show()}>
          {themes.map((t) => (
            <article
              key={t.id}
              onMouseEnter={() => show(t.id)}
              onFocus={() => show(t.id)}
              onBlur={() => show()}
            >
              <div
                role="img"
                aria-label={t.title}
                style={{ backgroundImage: "url(/offices/" + t.id + ".webp)" }}
              />
              <strong>{t.title}</strong>
              <p>{t.description}</p>
              <button
                type="button"
                aria-label={"Choose " + t.title}
                onClick={() => {
                  show();
                  set(false);
                  void switchOffice(t.id);
                }}
              >
                Bu ofise geç
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
