export default function Button(
  props: React.ButtonHTMLAttributes<HTMLButtonElement>
) {
  const { className = "", ...rest } = props;
  return (
    <button
      className={
        "px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand/90 transition " +
        className
      }
      {...rest}
    />
  );
}
