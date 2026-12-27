import {
  ContentBody,
  ContentHeader,
  ContentFooter,
  ContentLayoutRoot,
  MainContentRoot,
  PreviewItem,
  PreviewSidebar,
  Stepper,
} from './ContentLayoutComponents';

export {
  ContentBody,
  ContentHeader,
  ContentFooter,
  ContentLayoutRoot,
  MainContentRoot,
  PreviewItem,
  PreviewSidebar,
  Stepper,
};

export const MainContent = Object.assign(MainContentRoot, {
  Header: ContentHeader,
  Body: ContentBody,
});

export const ContentLayout = Object.assign(ContentLayoutRoot, {
  Stepper,
  Footer: ContentFooter,
  MainContent,
  PreviewSidebar,
  PreviewItem,
});
