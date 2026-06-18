import { PageHeader } from '@/components/ui/PageHeader'
import { GymForm } from '@/components/gyms/GymForm'

export default function NewGymPage() {
  return (
    <div>
      <PageHeader title="体育館を登録" backHref="/gyms" />
      <GymForm />
    </div>
  )
}
