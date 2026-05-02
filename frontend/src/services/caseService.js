import { supabase } from '../lib/supabase'

export const caseService = {
  getMyCases: async (userId, role) => {
  let query = supabase.from('cases').select('*')

  if (role === 'insurer') {
    // insurers see all cases
  } else {
    const roleColumn = {
      claimant_advocate: 'claimant_advocate_id',
      respondent_advocate: 'respondent_advocate_id',
      insurer_advocate: 'insurer_advocate_id',
      investigator: 'investigator_id',
    }[role]
    query = query.eq(roleColumn, userId)
  }

  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) throw error
  return data
},
  getCaseById: async (id) => {
    const { data, error } = await supabase.from('cases').select('*').eq('id', id).single()
    if (error) throw error
    return data
  },
  createCase: async (payload) => {
    const year = new Date().getFullYear()
    const rand = Math.floor(10000 + Math.random() * 90000)
    const { data, error } = await supabase.from('cases').insert({
      ...payload,
      mact_case_number: `MACT/SC/${year}/${rand}`
    }).select().single()
    if (error) throw error
    return data
  },
  updateCaseStatus: async (id, status) => {
    const { data, error } = await supabase.from('cases').update({ status }).eq('id', id)
    if (error) throw error
    return data
  },
  assignCase: async (id, payload) => {
    const { data, error } = await supabase.from('cases').update(payload).eq('id', id)
    if (error) throw error
    return data
  },
}