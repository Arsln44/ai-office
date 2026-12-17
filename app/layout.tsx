import "@fontsource-variable/nunito";
import "./style.css";
import { strings } from "./strings";
export const metadata = { title: strings.app.name };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
