export type XinxiangUniversity = {
  id: string;
  name: string;
};

export const xinxiangUniversities: XinxiangUniversity[] = [
  { id: 'hist', name: '河南科技学院' },
  { id: 'htu', name: '河南师范大学' },
  { id: 'xxmu', name: '新乡医学院' },
  { id: 'xxu', name: '新乡学院' },
  { id: 'hait', name: '河南工学院' },
  { id: 'xxie', name: '新乡工程学院' },
  { id: 'sqmc', name: '新乡医学院三全学院' },
  { id: 'xkc', name: '河南科技学院新科学院' },
  { id: 'xxvtc', name: '新乡职业技术学院' },
];

export const defaultXinxiangUniversityId = 'hist';

export function findXinxiangUniversityNameById(id: string): string {
  const match = xinxiangUniversities.find((item) => item.id === id);
  return match?.name ?? '';
}
