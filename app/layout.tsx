import "@fontsource-variable/nunito";
import "./style.css";
export const metadata = { title: "AI Office" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
