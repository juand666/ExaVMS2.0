import StatusIndicator from '../StatusIndicator';

export default function StatusIndicatorExample() {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-6">
        <StatusIndicator status="online" showLabel />
        <StatusIndicator status="offline" showLabel />
        <StatusIndicator status="warning" showLabel />
        <StatusIndicator status="error" showLabel />
      </div>
      <div className="flex items-center gap-4">
        <StatusIndicator status="online" size="sm" />
        <StatusIndicator status="online" size="md" />
        <StatusIndicator status="online" size="lg" />
      </div>
    </div>
  );
}