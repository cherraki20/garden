import { paper } from '../systems/assets'
import { texture } from './common'

// Hand-traced, in source pixel space. Never baked into the original image.
export function silhouette() {
  const g = paper(621, 1104)
  g.scale(0.5, 0.5)
  g.fillStyle = 'white'
  const subject = new Path2D(`M550 620 L549 486 Q550 452 581 451 L662 450 Q700 450 698 495
 C760 514 818 597 837 662 L821 648 Q860 697 829 782
 Q905 870 865 892 Q885 845 846 834 L847 881 L810 926
 Q919 933 899 1017 Q890 1120 833 1181 L811 1212
 L815 1257 Q852 1300 863 1373 Q915 1515 845 1641
 L443 1641 L461 1608 Q369 1580 356 1550 L378 1423
 L404 1393 L367 1363 L385 1333 L361 1288 Q339 1183 387 1065
 L407 973 Q420 832 515 830 Q493 744 521 679 Q517 624 550 620 Z`)
  g.fill(subject)
  g.lineWidth = 8
  g.strokeStyle = 'white'
  g.stroke(subject)
  return texture(g.canvas)
}
