import { motion } from 'motion/react';
import { pageTransitionVariants } from '../../utils/motionVariants';

function PageTransition({ children }) {
  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {children}
    </motion.div>
  );
}

export default PageTransition;
