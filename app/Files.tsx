import { DiagnosticButton } from "./DiagnosticButton";
import { download } from "./archive";
import { useRef, useState } from "react";
import { FolderOpen, FileCode2, X } from "lucide-react";
import hljs from "highlight.js/lib/common";
import "highlight.js/styles/github.css";
import { diffLines } from "diff";
import { latest, load, runs, useProjects, type Project } from "./projects";
import { strings } from "./strings";

const copy = strings.files;

function Tree({
  paths,
  pick,
  prefix = "",
}: {
  paths: string[];
  pick: (path: string) => void;
  prefix?: string;
}) {
  const names = [
    ...new Set(paths.map((p) => p.slice(prefix.length).split("/")[0])),
  ].sort();
  return (
    <div className="branches">
      {names.map((name) => {
        const path = prefix + name,
          children = paths.filter((p) => p.startsWith(path + "/"));
        return children.length ? (
          <details open key={path}>
            <summary>{name}</summary>
            <Tree paths={children} pick={pick} prefix={path + "/"} />
          </details>
        ) : (
          <button key={path} title={path} onClick={() => pick(path)}>
            <FileCode2 size={16} />
            {name}
          </button>
        );
      })}
    </div>
  );
}
function Viewer({ project }: { project: Project }) {
  const files = latest(project);
  const [path, choose] = useState(""),
    [version, setVersion] = useState(-1),
    [diff, toggle] = useState(false);
  const revisions = project.history.filter((f) => f.path === path);
  const idx = version < 0 ? revisions.length - 1 : version;
  const file = revisions[idx];
  const ext = path.split(".").pop() || "";
  return (
    <div className="browser-grid">
      <div>
        <Tree
          paths={[...files.keys()]}
          pick={(p) => {
            choose(p);
            setVersion(-1);
            toggle(false);
          }}
        />
      </div>
      <div>
        {file ? (
          <>
            <strong>{path}</strong>
            <select
              aria-label={copy.revision}
              value={version}
              onChange={(e) => setVersion(+e.target.value)}
            >
              {revisions
                .map((v, i) => (
                  <option key={i} value={i === revisions.length - 1 ? -1 : i}>
                    {copy.revisionLabel(
                      i + 1,
                      v.author,
                      new Date(v.time).toLocaleString(),
                    )}
                  </option>
                ))
                .reverse()}
            </select>
            <button onClick={() => toggle(!diff)}>
              {diff ? copy.code : copy.diff}
            </button>
            {diff ? (
              <pre>
                {diffLines(revisions[idx - 1]?.content || "", file.content, {
                  timeout: 300,
                })?.map((line, i) => (
                  <span
                    key={i}
                    style={{
                      display: "block",
                      background: line.added
                        ? "#d6f5dd"
                        : line.removed
                          ? "#ffe2e0"
                          : "transparent",
                    }}
                  >
                    {line.added ? "+ " : line.removed ? "- " : "  "}
                    {line.value}
                  </span>
                )) ?? copy.diffTooLarge}
              </pre>
            ) : (
              <pre>
                <code
                  dangerouslySetInnerHTML={{
                    __html: hljs.highlight(file.content, {
                      language: hljs.getLanguage(ext) ? ext : "plaintext",
                    }).value,
                  }}
                />
              </pre>
            )}
          </>
        ) : (
          <p>{files.size ? copy.choose : copy.empty}</p>
        )}
      </div>
    </div>
  );
}
export default function Files() {
  const modal = useRef<HTMLDialogElement>(null);
  const current = useProjects((s) => s.current);
  const [past, list] = useState<Project[]>([]),
    [id, select] = useState(""),
    [failed, setFailed] = useState(false);
  const items = [
    ...(current ? [current] : []),
    ...past.filter((p) => p.id !== current?.id),
  ];
  const project = items.find((p) => p.id === id) || items[0];
  return (
    <div className="panel-card">
      <h2>{copy.title}</h2>
      <p>{copy.description}</p>
      <button
        onClick={async () => {
          select("");
          setFailed(false);
          modal.current!.showModal();
          try {
            const saved = await Promise.all((await runs()).map(load));
            list(
              saved
                .filter((p): p is Project => !!p)
                .sort((a, b) => b.time - a.time),
            );
          } catch {
            setFailed(true);
          }
        }}
      >
        <FolderOpen size={18} /> {copy.title}
      </button>
      <dialog className="project-browser" ref={modal}>
        <h2>
          {copy.title}
          <button
            aria-label={copy.close}
            onClick={() => modal.current!.close()}
          >
            <X />
          </button>
        </h2>
        {project ? (
          <>
            <select
              aria-label={copy.project}
              value={project.id}
              onChange={(e) => select(e.target.value)}
            >
              {items.map((p) => (
                <option key={p.id} value={p.id}>
                  {new Date(p.time).toLocaleString()} · {p.goal}
                </option>
              ))}
            </select>
            <button
              disabled={!project.history.length}
              onClick={() => download(project)}
            >
              {copy.download}
            </button>
            <DiagnosticButton id={project.id} />
            <Viewer key={project.id} project={project} />
          </>
        ) : (
          <p>{failed ? copy.loadError : copy.noRun}</p>
        )}
      </dialog>
    </div>
  );
}
