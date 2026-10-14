export type UserRole = 'SUPER_ADMIN' | 'AGENT' | 'CLIENT'
export type PropertyType = 'MAISON' | 'TERRAIN'
export type PropertySubtype = 'STUDIO' | '2_PIECES' | '3_PIECES' | 'VILLA' | 'DUPLEX' | 'RESIDENTIEL' | 'AGRICOLE' | 'COMMERCIAL'
export type TransactionType = 'LOCATION' | 'VENTE'
export type PropertyStatus = 'BROUILLON' | 'EN_ATTENTE' | 'VALIDE' | 'PUBLIE' | 'LOUE' | 'VENDU' | 'ARCHIVE'
export type VisitStatus = 'DEMANDE' | 'ASSIGNEE' | 'CONFIRMEE' | 'REALISEE' | 'ANNULEE'
export type ReliabilityLevel = 'FAIBLE' | 'MOYEN' | 'ELEVE' | 'EXCELLENT'

export interface Profile {
  id: string
  email: string | null
  full_name: string | null
  phone: string | null
  role: UserRole
  agent_code: string | null
  avatar_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Proprietaire {
  id: string
  nom: string
  prenoms: string | null
  telephone: string
  whatsapp: string | null
  adresse: string | null
  notes_internes: string | null
  niveau_fiabilite: ReliabilityLevel
  created_by: string | null
  assigned_agent_id: string | null
  created_at: string
  updated_at: string
}

export interface Bien {
  id: string
  titre: string
  description: string | null
  prix: number
  type: PropertyType
  sous_type: PropertySubtype | null
  transaction: TransactionType
  adresse: string
  pays?: string | null
  ville?: string | null
  quartier?: string | null
  village?: string | null
  latitude: number | null
  longitude: number | null
  status: PropertyStatus
  agent_id: string
  proprietaire_id: string
  published_at: string | null
  created_at: string
  updated_at: string
  // relations
  photos?: PhotoBien[]
  agent?: Profile
  proprietaire?: Proprietaire
}

export interface PhotoBien {
  id: string
  bien_id: string
  url: string
  storage_path: string | null
  is_cover: boolean
  ordre: number
  created_at: string
}

export interface Visite {
  id: string
  bien_id: string
  client_id: string | null
  agent_id: string | null
  status: VisitStatus
  date_souhaitee: string | null
  date_confirmee: string | null
  notes_client: string | null
  created_at: string
  updated_at: string
  bien?: Bien
  client?: Profile
  agent?: Profile
}

export interface RapportVisite {
  id: string
  visite_id: string
  date_visite: string
  presence_client: boolean
  observations: string | null
  conclusion: string | null
  created_by: string | null
  created_at: string
}
