import { useEffect, useState } from "react";
import { readFile } from "./api/materials";
import type { Material } from "./library";
export function Attachment({
  file,
  id,
  preview,
}: {
  file: NonNullable<Material["file"]>;
  id?: string;
  preview?: File;
}) {
  const [url, set] = useState<string>();
  const [error, fail] = useState(false);
  useEffect(() => {
    let active = true,
      src = "";
    fail(false);
    set(undefined);
    Promise.resolve(preview ?? readFile(file.storageId ?? id!))
      .then((blob) => {
        if (active) {
          src = URL.createObjectURL(blob);
          set(src);
        }
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
      URL.revokeObjectURL(src);
    };
  }, [id, preview, file.storageId]);
  const style = { maxWidth: "100%", maxHeight: 300, display: "block" };
  return (
    <div>
      {file.name}
      {error ? (
        <p>Файл недоступен.</p>
      ) : (
        url &&
        (file.type.startsWith("video") ? (
          <video
            controls
            playsInline
            preload="metadata"
            style={style}
            src={url}
            onError={() => fail(true)}
          />
        ) : file.type.startsWith("image") ? (
          <img
            style={style}
            src={url}
            alt={file.name}
            onError={() => fail(true)}
          />
        ) : (
          <a className="textlink" href={url} download={file.name}>
            Скачать TXT
          </a>
        ))
      )}
    </div>
  );
}

