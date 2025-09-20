import { useState } from 'react';
import { Button } from '@/components/ui/button';
import AddHostDialog from '../AddHostDialog';

export default function AddHostDialogExample() {
  const [open, setOpen] = useState(false);

  return (
    <div className="p-4">
      <Button onClick={() => setOpen(true)}>
        Open Add Host Dialog
      </Button>
      
      <AddHostDialog
        open={open}
        onOpenChange={setOpen}
        onSubmit={(data) => console.log('Host data:', data)}
      />
    </div>
  );
}