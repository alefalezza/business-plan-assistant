import { BootstrapFormalities } from '../components/bootstrapPanels.tsx';
import { StepHeader } from '../components/common.tsx';
import { ItemList } from '../components/itemList.tsx';

export const DecisionsView = () => (
  <>
    <StepHeader title="Cosa hai deciso, e perché?">
      Registra le scelte, le alternative scartate e cosa ti farebbe cambiare idea. Così le ritrovi quando le
      condizioni cambiano.
    </StepHeader>
    <ItemList section="decisions" />
    <BootstrapFormalities />
  </>
);
