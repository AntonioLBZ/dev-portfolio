export const NAV_ITEMS = [
    { id: 'inicio', label: 'Inicio' },
    { id: 'proyectos', label: 'Proyectos' },
    { id: 'experiencia', label: 'Experiencia' },
    { id: 'stack', label: 'Stack' },
    { id: 'formacion', label: 'Formación' },
    { id: 'sobre-mi', label: 'Sobre mí' },
    { id: 'contacto', label: 'Contacto' },
] as const;

export type SectionId = (typeof NAV_ITEMS)[number]['id'];
