import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ahgrlsnxpyanfnxdjhhp.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFoZ3Jsc254cHlhbmZueGRqaGhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MDc0MzcsImV4cCI6MjExMjk4MzQzN30.JFUv2TIRXfQO6ffg_LpWgoLqDCzH8tBuXV97M47DidM'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
