const variants = {
  default: "button",
  outline: "button button-outline",
  ghost: "button button-ghost",
};

export function Button({
  variant = "default",
  className = "",
  ...props
}: React.ComponentProps<"button"> & { variant?: keyof typeof variants }) {
  return (
    <button className={`${variants[variant]} ${className}`.trim()} {...props} />
  );
}
