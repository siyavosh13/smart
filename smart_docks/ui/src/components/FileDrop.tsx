import { useRef, useState } from "react";

export default function FileDrop({ onFile }: { onFile: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [hover, setHover] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setHover(true);
      }}
      onDragLeave={() => setHover(false)}
      onDrop={(e) => {
        e.preventDefault();
        setHover(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      className={
        "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer " +
        (hover ? "border-brand bg-brand/5" : "border-gray-300 bg-white")
      }
      onClick={() => ref.current?.click()}
    >
      <p className="mb-2 text-gray-700">
        فایل را بکشید و رها کنید یا کلیک کنید
      </p>
      <input
        ref={ref}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
    </div>
  );
}
