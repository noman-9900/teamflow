
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="container">
      <h1>404 - Page not found</h1>
      <Link to="/">Go to home</Link>
    </main>
  );
}
