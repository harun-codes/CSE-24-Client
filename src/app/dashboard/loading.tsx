import {
  Loading,
} from "./_components/Feedback";

export default function Pending() {
  return (
    <main
      className="
        mx-auto
        max-w-4xl
        p-5
      "
    >
      <Loading
        label="Opening dashboard…"
      />
    </main>
  );
}
