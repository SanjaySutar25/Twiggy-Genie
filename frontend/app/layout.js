import "./globals.css";

export const metadata = { title: "Twiggy Genie", description: "Order food by chatting" };

export default function Layout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700&family=Figtree:wght@400;600&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
