import CameraGrid from '../CameraGrid';

//todo: remove mock functionality
export default function CameraGridExample() {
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
      hostId: 'ava',
      hostName: 'Avellaneda',
      cameraName: 'Parking Lot',
      status: 'online' as const,
      kind: 'live_jpeg' as const,
    },
    {
      id: 'cam3',
      hostId: 'hel',
      hostName: 'Helios',
      cameraName: 'Back Yard',
      status: 'loading' as const,
      kind: 'live_hls' as const,
    },
    {
      id: 'cam4',
      hostId: 'hel',
      hostName: 'Helios',
      cameraName: 'Side Gate',
      status: 'error' as const,
      kind: 'live_hls' as const,
    },
  ];

  return (
    <div className="p-4">
      <CameraGrid
        cameras={mockCameras}
        title="Security Overview"
        editable={true}
        onSave={() => console.log('Save triggered')}
        onShare={() => console.log('Share triggered')}
        onAddCamera={() => console.log('Add camera triggered')}
      />
    </div>
  );
}