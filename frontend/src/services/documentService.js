import { supabase } from '../lib/supabase'

export const documentService = {
  uploadDocument: async (caseId, file, docType, userId) => {
    const path = `cases/${caseId}/${Date.now()}_${file.name}`
    const { error: uploadError } = await supabase.storage.from('documents').upload(path, file)
    if (uploadError) throw uploadError

    const { data, error } = await supabase.from('documents').insert({
      case_id: caseId,
      uploaded_by: userId,
      document_type: docType,
      file_name: file.name,
      storage_path: path
    }).select().single()
    if (error) throw error
    return data
  },
  getCaseDocuments: async (caseId) => {
    const { data, error } = await supabase.from('documents').select('*').eq('case_id', caseId)
    if (error) throw error
    return data
  },
  getDownloadUrl: async (storagePath) => {
    const { data } = await supabase.storage.from('documents').createSignedUrl(storagePath, 3600)
    return data?.signedUrl
  }
}