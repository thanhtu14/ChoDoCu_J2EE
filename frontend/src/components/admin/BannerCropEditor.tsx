import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

const WIDTH = 1200;
const HEIGHT = 380;

type Position = { x: number; y: number };

export interface BannerCropEditorHandle {
  exportCroppedFile: () => Promise<File | null>;
}

interface Props {
  title: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
}

function imageSize(image: HTMLImageElement, zoom: number) {
  const scale = Math.max(WIDTH / image.naturalWidth, HEIGHT / image.naturalHeight) * zoom;
  return { width: image.naturalWidth * scale, height: image.naturalHeight * scale };
}

function clampPosition(position: Position, image: HTMLImageElement, zoom: number): Position {
  const size = imageSize(image, zoom);
  return {
    x: Math.min(0, Math.max(WIDTH - size.width, position.x)),
    y: Math.min(0, Math.max(HEIGHT - size.height, position.y)),
  };
}

const BannerCropEditor = forwardRef<BannerCropEditorHandle, Props>(function BannerCropEditor(
  { title, file, onFileChange },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [source, setSource] = useState("");
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState<Position>({ x: 0, y: 0 });

  useEffect(() => {
    if (!file) {
      setSource("");
      setImage(null);
      imageRef.current = null;
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setSource(objectUrl);
    setZoom(1);
    setPosition({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  useEffect(() => {
    if (!source) return;
    const nextImage = new Image();
    nextImage.onload = () => {
      imageRef.current = nextImage;
      setImage(nextImage);
      const size = imageSize(nextImage, 1);
      setPosition({ x: (WIDTH - size.width) / 2, y: (HEIGHT - size.height) / 2 });
    };
    nextImage.src = source;
    return () => { nextImage.onload = null; };
  }, [source]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const size = imageSize(image, zoom);
    const bounded = clampPosition(position, image, zoom);
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.drawImage(image, bounded.x, bounded.y, size.width, size.height);
  }, [image, zoom, position]);

  useImperativeHandle(ref, () => ({
    exportCroppedFile: () => new Promise((resolve) => {
      const canvas = canvasRef.current;
      const currentImage = imageRef.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context || !file || !currentImage) return resolve(null);
      const size = imageSize(currentImage, zoom);
      const bounded = clampPosition(position, currentImage, zoom);
      context.clearRect(0, 0, WIDTH, HEIGHT);
      context.drawImage(currentImage, bounded.x, bounded.y, size.width, size.height);
      const outputType = file.type || "image/jpeg";
      canvas.toBlob((blob) => {
        if (!blob) return resolve(null);
        const extension = outputType === "image/png" ? "png" : outputType === "image/webp" ? "webp" : "jpg";
        resolve(new File([blob], `banner-${Date.now()}.${extension}`, { type: blob.type || outputType }));
      }, outputType, 0.92);
    }),
  }), [file, image, zoom, position]);

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!image || event.buttons !== 1) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const scaleX = WIDTH / bounds.width;
    const scaleY = HEIGHT / bounds.height;
    setPosition((current) => clampPosition({
      x: current.x + event.movementX * scaleX,
      y: current.y + event.movementY * scaleY,
    }, image, zoom));
  };

  const changeZoom = (nextZoom: number) => {
    if (image) {
      const oldSize = imageSize(image, zoom);
      const nextSize = imageSize(image, nextZoom);
      const factor = nextZoom / zoom;
      setPosition((current) => clampPosition({
        x: WIDTH / 2 + (current.x + oldSize.width / 2 - WIDTH / 2) * factor - nextSize.width / 2,
        y: HEIGHT / 2 + (current.y + oldSize.height / 2 - HEIGHT / 2) * factor - nextSize.height / 2,
      }, image, nextZoom));
    }
    setZoom(nextZoom);
  };

  return <article className="admin-banner-editor">
    <header className="admin-banner-editor-heading"><strong>{title}</strong><small>Tỷ lệ hiển thị 1200 × 380</small></header>
    <div className={`admin-banner-crop-viewport ${image ? "has-image" : ""}`}>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        aria-label={`Khung xem trước ảnh banner ${title}`}
        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={move}
      />
      {!file && <span>Chọn ảnh để xem trước và căn khung</span>}
      {file && !image && <span>Đang tải ảnh xem trước…</span>}
      {file && image && <small>Kéo ảnh để căn vị trí</small>}
    </div>
    <label className="admin-banner-file-picker"><span>{file ? "Đổi ảnh" : "Chọn ảnh từ máy"}</span><small>{file?.name ?? "JPG, PNG hoặc WEBP · tối đa 10 MB"}</small>
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { onFileChange(event.target.files?.[0] ?? null); event.currentTarget.value = ""; }}/>
    </label>
    {file && image && <label className="admin-banner-zoom">Phóng to <input type="range" min="1" max="3" step="0.01" value={zoom} onChange={(event) => changeZoom(Number(event.target.value))}/><output>{zoom.toFixed(1)}×</output></label>}
  </article>;
});

export default BannerCropEditor;
