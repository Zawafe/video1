
export default function StatusBadge({
  status,
}: {
  status: string;
}) {
  const classStatus = status.replace(/_/g, "-");
  const displayStatus = status.replace(/_/g, " ");

  return (
    <span className={`status status-${classStatus}`}>
      ● {displayStatus}
    </span>
  );
}
