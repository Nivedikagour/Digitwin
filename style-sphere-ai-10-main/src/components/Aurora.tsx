/** Ambient background: soft cream-beige washes, kept very quiet. */
export function Aurora() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -left-40 -top-40 h-[38rem] w-[38rem] rounded-full bg-lilac/50 blur-[130px] animate-blob" />
      <div
        className="absolute -right-32 top-20 h-[32rem] w-[32rem] rounded-full bg-mint/50 blur-[140px] animate-blob"
        style={{ animationDelay: "-7s" }}
      />
      <div
        className="absolute bottom-[-14rem] left-1/3 h-[34rem] w-[34rem] rounded-full bg-peach/45 blur-[140px] animate-blob"
        style={{ animationDelay: "-13s" }}
      />
      <div className="absolute inset-0 bg-background/40" />
    </div>
  );
}
