import { useSelected } from '../../store/useShop.js';
import PileStage from './PileStage.jsx';
import PileStack from './PileStack.jsx';

export default function PileView() {
  const record = useSelected();
  if (!record) return null;
  return (
    <div className="pile absolute inset-0">
      <PileStage record={record} />
      <PileStack />
    </div>
  );
}
