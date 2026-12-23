import type { CaseStudy } from '../caseStudies';

const study: CaseStudy = {
  slug: 'vila-da-folha-java',
  languages: ['Java'],
  coauthors: [
    'Giovanni Estevam dos Santos',
    'João Vitor Lopes Fagundes',
    'Pedro Ricoy de Oliveira e Silva',
  ],
  pt: {
    seoTitle: 'Vila da Folha: aplicação Java Swing em MVC',
    seoDescription: 'Aplicação desktop em Java para gerenciar moradores e missões, com orientação a objetos, MVC, Swing e persistência em arquivos CSV.',
    sections: [
      {
        heading: 'O problema',
        paragraphs: [
          'Aplicar orientação a objetos em um sistema desktop completo, gerenciando os moradores (ninjas e civis) e as missões de uma vila inspirada em Konoha.',
        ],
      },
      {
        heading: 'O que a aplicação faz',
        items: [
          'Cadastro, listagem, busca e remoção de moradores.',
          'Criação de missões por nível, atribuição a ninjas e mudança de status.',
          'Gravação dos dados em moradores.csv e missoes.csv.',
        ],
      },
      {
        heading: 'Organização do código',
        paragraphs: [
          'O projeto segue MVC: o modelo tem a classe abstrata Morador, estendida por Ninja e Civil; a visão usa Java Swing; o controlador liga os eventos da interface ao modelo; e classes DAO cuidam da leitura e escrita dos arquivos.',
          'O código é documentado com Javadoc e o repositório traz os diagramas de classes.',
        ],
      },
    ],
  },
  en: {
    seoTitle: 'Vila da Folha: a Java Swing app built with MVC',
    seoDescription: 'Java desktop application to manage residents and missions, with object-oriented design, MVC, Swing and CSV file persistence.',
    sections: [
      {
        heading: 'The problem',
        paragraphs: [
          'Applying object-oriented programming to a complete desktop system that manages the residents (ninjas and civilians) and missions of a village inspired by Konoha.',
        ],
      },
      {
        heading: 'What it does',
        items: [
          'Add, list, search and remove residents.',
          'Create missions by rank, assign ninjas and change their status.',
          'Save data to moradores.csv and missoes.csv.',
        ],
      },
      {
        heading: 'Code organization',
        paragraphs: [
          'The project follows MVC: the model has an abstract Morador class extended by Ninja and Civil; the view uses Java Swing; the controller wires interface events to the model; and DAO classes read and write the files.',
          'The code is documented with Javadoc and the repository includes class diagrams.',
        ],
      },
    ],
  },
};

export default study;
