import { useState } from 'react';
import { TextField } from './TextField';

async function resize(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 ** 2)
    throw new Error();
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    for (const edge of [960, 720, 480, 320]) {
      const scale = Math.min(1, edge / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      ctx.fillStyle = '#20231e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/jpeg', 0.78);
      if (url.startsWith('data:image/jpeg;base64,') && url.length <= 80023) return url;
    }
    throw new Error();
  } finally {
    image.close();
  }
}

type Props = {
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (value: string) => void;
  setLoading: (loading: boolean) => void;
};

export function PosterField({value, error, disabled, onChange, setLoading}: Props) {
  const [failed, setFailed] = useState('');
  const [fileError, setFileError] = useState(false);
  const src = value.trim();
  const uploaded = src.startsWith('data:image/jpeg;base64,');
  const url = URL.canParse(src) ? new URL(src) : null;
  const preview = uploaded || (url?.protocol === 'https:' && !url.username && !url.password);

  function change(next: string) {
    setFailed('');
    setFileError(false);
    onChange(next);
  }

  async function upload(file: File) {
    setLoading(true);
    try {
      change(await resize(file));
    } catch {
      setFileError(true);
    } finally {
      setLoading(false);
    }
  }

  return <fieldset disabled={disabled} className="min-w-0 space-y-2 text-sm">
    <TextField label="Poster URL (optional)" type="url" maxLength={2048}
      placeholder="https://…" value={uploaded ? '' : value}
      onChange={e => change(e.target.value)} error={error} />
    <label className="block font-medium">Upload poster
      <input type="file" accept="image/jpeg,image/png,image/webp"
        className="mt-1 block w-full text-xs file:mr-2 file:rounded-lg file:border file:px-3 file:py-2 file:cursor-pointer"
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void upload(file);
        }} />
    </label>
    <p className="text-xs">JPEG, PNG or WebP up to 5 MB. Uploading replaces the link.</p>
    {fileError && <p role="alert">Couldn’t read that file. Choose a smaller or different image.</p>}
    {preview && failed !== src && <img key={src} src={src} alt="Poster preview"
      className="w-full rounded-lg object-contain max-h-36" referrerPolicy="no-referrer"
      onError={() => setFailed(src)} />}
    {src && failed === src && <p role="alert">Preview unavailable. Use a direct image link or upload a file. If the image fails, visitors see fallback artwork.</p>}
    {src && <button type="button" className="underline" onClick={() => change('')}>Remove poster</button>}
  </fieldset>;
}
