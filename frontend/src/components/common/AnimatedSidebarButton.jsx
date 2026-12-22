import { motion } from 'motion/react';

function AnimatedSidebarButton({ active, icon: Icon, label, badge, onClick, layoutId = 'sidebar-active' }) {
  return (
    <motion.button
      type="button"
      className={active ? 'active' : ''}
      onClick={onClick}
      whileHover={{}}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      aria-current={active ? 'page' : undefined}
    >
      <Icon size={17} />
      <span>{label}</span>
      {badge > 0 && <i>{badge}</i>}
      {active && <motion.span className="sidebar-nav-underline" layoutId={layoutId} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
    </motion.button>
  );
}

export default AnimatedSidebarButton;
