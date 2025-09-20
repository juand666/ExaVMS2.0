import CameraTile from '../CameraTile';

//todo: remove mock functionality
export default function CameraTileExample() {
  const mockCameras = [
    {
      id: 'cam1',
      hostId: 'ava',
      hostName: 'Avellaneda',
      cameraName: 'Front Door',
      status: 'online' as const,
      kind: 'live_hls' as const,
    },
    {
      id: 'cam2',
      hostId: 'hel',
      hostName: 'Helios',
      cameraName: 'Parking Lot',
      status: 'loading' as const,
      kind: 'live_jpeg' as const,
    },
    {
      id: 'cam3',
      hostId: 'off',
      hostName: 'Offline Server',
      cameraName: 'Back Yard',
      status: 'error' as const,
      kind: 'live_hls' as const,
    },
  ];

  return (
    <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {mockCameras.map((camera) => (
        <CameraTile key={camera.id} {...camera} />
      ))}
    </div>
  );
}