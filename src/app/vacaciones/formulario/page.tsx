import { notFound, redirect } from "next/navigation"
import { eq } from "drizzle-orm"
import { db } from "@/db"
import { personnelLeaves } from "@/db/schema/personnel"
import { getSession } from "@/lib/session"
import { canManageUsers } from "@/lib/permissions"
import { getPersonnelById, getPersonnelByLinkedUser } from "@/modules/personnel/data/queries"
import { VacationFormSheet, type VacationFormInitial } from "@/modules/personnel/components/VacationFormSheet"

// Formulario imprimible de solicitud de vacaciones. Vive fuera de (crm) para
// que no cargue el menú lateral y la hoja salga limpia al imprimir.
//   /vacaciones/formulario               → en blanco (con los datos propios si los hay)
//   /vacaciones/formulario?leave=<id>    → prellenado desde una solicitud
//   /vacaciones/formulario?personnel=<id> → en blanco para otra persona (solo admin)
export default async function VacationFormPage({
  searchParams,
}: {
  searchParams: Promise<{ leave?: string; personnel?: string }>
}) {
  const session = await getSession()
  if (!session) redirect("/login")

  const { leave: leaveId, personnel: personnelId } = await searchParams
  const isManager = canManageUsers(session)

  let leave: typeof personnelLeaves.$inferSelect | undefined
  if (leaveId) {
    ;[leave] = await db.select().from(personnelLeaves).where(eq(personnelLeaves.id, leaveId)).limit(1)
    if (!leave) notFound()
  }

  const targetPersonnelId = leave?.personnelId ?? personnelId
  const person = targetPersonnelId
    ? await getPersonnelById(targetPersonnelId)
    : await getPersonnelByLinkedUser(session.userId)

  // Un empleado solo puede ver su propio formulario; un admin, el de cualquiera.
  if (targetPersonnelId && !isManager && person?.linkedUserId !== session.userId) notFound()

  const initial: VacationFormInitial = {
    fullName: person?.fullName ?? "",
    position: person?.position ?? "",
    documentNumber: person?.documentNumber ?? "",
    startDate: leave?.startDate ?? "",
    endDate: leave?.endDate ?? "",
    daysCount: leave ? String(Number(leave.daysCount)) : "",
    reason: leave?.notes ?? "",
  }

  const backHref = isManager && person && targetPersonnelId ? `/personal/${person.id}` : "/perfil"

  return <VacationFormSheet initial={initial} backHref={backHref} />
}
