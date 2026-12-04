import type { ProjectFields } from '../../core/contracts/project.ts'

export const projectLimits = { name: 120, description: 1000, notes: 4000 }

export function validateProject(fields: ProjectFields): ProjectFields {
  const name = fields.name.trim()
  if (!name) throw new Error('Bitte gib einen Projektnamen ein.')
  if (name.length > projectLimits.name || fields.description.length > projectLimits.description ||
      fields.notes.length > projectLimits.notes) throw new Error('Ein Projektfeld ist zu lang.')
  if (!/^#[0-9a-f]{6}$/i.test(fields.color)) throw new Error('Die Projektfarbe ist ungültig.')
  return { ...fields, name, description: fields.description.trim(), notes: fields.notes.trim() }
}

