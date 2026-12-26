import { ErrorBoundary } from "@/components/ErrorBoundary";
import { RoomsideApp } from "@/components/RoomsideApp";

export default function Home() {
  return (
    <ErrorBoundary>
      <RoomsideApp />
    </ErrorBoundary>
  );
}
