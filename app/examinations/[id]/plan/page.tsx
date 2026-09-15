import TreatmentWorkspace from '../../../components/TreatmentWorkspace';
import '../../../treatment.css';

export default async function ExaminationPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TreatmentWorkspace examinationId={id} />;
}
