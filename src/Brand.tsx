import { t } from "./i18n";
import { useEffect, useRef } from "react";
export function Brand() {
  return (
    <div className="brand brandLogo">
      <img src={import.meta.env.BASE_URL + "CronoBebe.jpeg"} alt="CronoBebe" width="2048" height="2048" />
    </div>
  );
}
export function Botanical() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!,
      ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 600, 520);
    ctx.lineCap = "round";
    function leaf(
      x: number,
      y: number,
      a: number,
      length: number,
      width: number,
    ) {
      if (!ctx) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(
        width,
        -length * 0.2,
        width * 0.78,
        -length * 0.8,
        0,
        -length,
      );
      ctx.bezierCurveTo(
        -width * 0.55,
        -length * 0.65,
        -width * 0.88,
        -length * 0.18,
        0,
        0,
      );
      ctx.fillStyle = "rgba(198,180,158,.095)";
      ctx.fill();
      ctx.strokeStyle = "rgba(239,217,186,.80)";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-width * 0.12, -length * 0.48, 0, -length);
      ctx.stroke();
      ctx.lineWidth = 0.65;
      for (let i = 1; i < 13; i++) {
        const t = i / 14,
          w = Math.sin(t * Math.PI) * width * 0.59;
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(-2, -length * t);
          ctx.quadraticCurveTo(
            sign * w * 0.65,
            -length * t - 4,
            sign * w,
            -length * t - 11,
          );
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    function stem(
      x: number,
      y: number,
      angle: number,
      length: number,
      count: number,
      curve: number,
    ) {
      if (!ctx) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.strokeStyle = "#c1ab9f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-curve * 0.15, -length * 0.42, curve, -length);
      ctx.stroke();
      for (let i = 1; i <= count; i++) {
        const t = i / (count + 1),
          px = curve * (1.3 * t * t - 0.3 * t),
          py = -length * (0.84 * t + 0.16 * t * t),
          s = i % 2 ? 1 : -1;
        leaf(
          px,
          py,
          s * (0.7 + 0.25 * (1 - t)),
          length * (0.31 - 0.16 * t),
          length * (0.075 - 0.038 * t),
        );
      }
      leaf(curve, -length, 0.17, length * 0.14, length * 0.034);
      ctx.restore();
    }
    stem(278, 531, -0.53, 326, 8, -39);
    stem(284, 524, 0.3, 420, 11, 45);
    stem(276, 527, 0.87, 291, 8, 27);
    stem(280, 526, -0.15, 370, 9, -35);
    stem(291, 524, 1.14, 233, 6, 9);
  }, []);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      width={600}
      height={520}
      className="botanical"
    />
  );
}

export function Copyright() { return <footer className="copyright">© {new Date().getFullYear()} Negrea Danut. {t("Toate drepturile rezervate.")}</footer>; }
