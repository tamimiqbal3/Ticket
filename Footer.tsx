export function Footer() {
  return (
    <footer className="border-t border-ink-600 mt-24">
      <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-paper/50">
        <span>&copy; {new Date().getFullYear()} PitKatel. Every ticket, verified.</span>
        <div className="flex gap-6">
          <span>bKash</span>
          <span>Nagad</span>
          <span>Rocket</span>
        </div>
      </div>
    </footer>
  );
}
