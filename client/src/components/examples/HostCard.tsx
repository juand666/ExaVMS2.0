import HostCard from '../HostCard';

//todo: remove mock functionality
export default function HostCardExample() {
  const mockHosts = [
    {
      id: 'ava',
      name: 'Avellaneda',
      baseUrl: 'https://ava:8971',
      status: 'online' as const,
      cameraCount: 12,
    },
    {
      id: 'hel',
      name: 'Helios',
      baseUrl: 'https://hel:8971',
      status: 'warning' as const,
      cameraCount: 8,
      lastSeen: '2 minutes ago',
    },
    {
      id: 'off',
      name: 'Offline Server',
      baseUrl: 'https://offline:8971',
      status: 'offline' as const,
      cameraCount: 0,
      lastSeen: '1 hour ago',
    },
  ];

  return (
    <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {mockHosts.map((host) => (
        <HostCard key={host.id} {...host} />
      ))}
    </div>
  );
}